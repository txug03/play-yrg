-- Phase 6: social (usernames, friends, feed, partners, duo challenge, weekly ranking rewards) and AI coach storage.
ALTER TABLE public.profiles
  ADD COLUMN username text,
  ADD COLUMN visibilidade_perfil text NOT NULL DEFAULT 'amigos',
  ADD COLUMN mostrar_nos_rankings boolean NOT NULL DEFAULT true,
  ADD COLUMN ia_consentimento boolean NOT NULL DEFAULT false,
  ADD COLUMN ia_consentimento_em timestamptz;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_username_format CHECK (username IS NULL OR username ~ '^[A-Za-z0-9_]{3,20}$');
ALTER TABLE public.profiles ADD CONSTRAINT profiles_visibilidade_check CHECK (visibilidade_perfil IN ('amigos','privado'));
CREATE UNIQUE INDEX profiles_username_lower_key ON public.profiles (lower(username));
GRANT UPDATE (visibilidade_perfil, mostrar_nos_rankings) ON public.profiles TO authenticated;

ALTER TABLE public.notification_settings
  ADD COLUMN amizades boolean NOT NULL DEFAULT true,
  ADD COLUMN empurroes boolean NOT NULL DEFAULT true,
  ADD COLUMN revisao_semanal boolean NOT NULL DEFAULT true;

CREATE OR REPLACE FUNCTION public.lisbon_week(_offset integer DEFAULT 0) RETURNS date
LANGUAGE sql STABLE SET search_path = public AS $$ SELECT public.week_start(public.local_today('Europe/Lisbon')) - 7 * _offset $$;
CREATE OR REPLACE FUNCTION public.lisbon_day_start() RETURNS timestamptz
LANGUAGE sql STABLE SET search_path = public AS $$ SELECT (public.local_today('Europe/Lisbon')::timestamp AT TIME ZONE 'Europe/Lisbon') $$;

-- Friendships ------------------------------------------------------------
CREATE TABLE public.friendships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  requester_id uuid NOT NULL,
  addressee_id uuid NOT NULL,
  estado text NOT NULL DEFAULT 'pendente' CHECK (estado IN ('pendente','aceite','recusada','bloqueada')),
  criado_em timestamptz NOT NULL DEFAULT now(),
  respondido_em timestamptz,
  CHECK (requester_id <> addressee_id)
);
CREATE UNIQUE INDEX friendships_pair_key ON public.friendships (least(requester_id, addressee_id), greatest(requester_id, addressee_id));
CREATE INDEX friendships_addressee_idx ON public.friendships (addressee_id);
CREATE INDEX friendships_requester_idx ON public.friendships (requester_id);
GRANT SELECT ON public.friendships TO authenticated;
GRANT ALL ON public.friendships TO service_role;
ALTER TABLE public.friendships ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own friendships select" ON public.friendships FOR SELECT TO authenticated
  USING (auth.uid() = requester_id OR (auth.uid() = addressee_id AND estado <> 'bloqueada'));

CREATE OR REPLACE FUNCTION public.friends_between(_a uuid, _b uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM friendships f WHERE f.estado = 'aceite'
    AND least(f.requester_id, f.addressee_id) = least(_a, _b) AND greatest(f.requester_id, f.addressee_id) = greatest(_a, _b)) $$;
REVOKE ALL ON FUNCTION public.friends_between(uuid, uuid) FROM PUBLIC, anon, authenticated;

-- Only answers about the caller, so it is safe inside RLS policies.
CREATE OR REPLACE FUNCTION public.is_my_friend(_other uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT public.friends_between(auth.uid(), _other) $$;
REVOKE ALL ON FUNCTION public.is_my_friend(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_my_friend(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.blocked_between(_a uuid, _b uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM friendships f WHERE f.estado = 'bloqueada'
    AND least(f.requester_id, f.addressee_id) = least(_a, _b) AND greatest(f.requester_id, f.addressee_id) = greatest(_a, _b)) $$;
REVOKE ALL ON FUNCTION public.blocked_between(uuid, uuid) FROM PUBLIC, anon, authenticated;

-- Aggregated, non-sensitive card (no task names). Internal only.
CREATE OR REPLACE FUNCTION public.social_card(_uid uuid) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE p profiles; w date := lisbon_week(); d date; due integer; done integer;
BEGIN
  SELECT * INTO p FROM profiles WHERE id = _uid;
  IF NOT FOUND THEN RETURN NULL; END IF;
  d := local_today(p.fuso_horario);
  due := tasks_due_count(_uid, d, p.fuso_horario);
  SELECT count(*) INTO done FROM task_completions c JOIN tasks t ON t.id = c.task_id
    WHERE c.user_id = _uid AND c.data = d AND t.tipo_periodo = 'diaria' AND t.ativa
      AND extract(dow FROM d)::smallint = ANY(t.dias_da_semana);
  RETURN jsonb_build_object('id', p.id, 'username', p.username, 'avatar', p.avatar, 'nivel', p.nivel,
    'streak', p.streak_atual, 'recorde', p.streak_recorde,
    'xp_semana', (SELECT coalesce(sum(delta), 0) FROM xp_activity WHERE user_id = _uid AND day BETWEEN w AND w + 6),
    'dias_semana', (SELECT count(*) FROM daily_summaries WHERE user_id = _uid AND cumprido AND data BETWEEN w AND w + 6),
    'hoje_feitas', least(done, due), 'hoje_total', due,
    'cumprido_hoje', coalesce((SELECT cumprido FROM daily_summaries WHERE user_id = _uid AND data = d), false),
    'livre_hoje', due = 0, 'privado', false);
END $$;
REVOKE ALL ON FUNCTION public.social_card(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.mini_card(_uid uuid) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object('id', id, 'username', username, 'avatar', avatar) FROM profiles WHERE id = _uid $$;
REVOKE ALL ON FUNCTION public.mini_card(uuid) FROM PUBLIC, anon, authenticated;

-- Username ------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.username_available(_u text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT coalesce(_u, '') ~ '^[A-Za-z0-9_]{3,20}$'
    AND NOT EXISTS (SELECT 1 FROM profiles WHERE lower(username) = lower(_u) AND id <> auth.uid()) $$;
REVOKE ALL ON FUNCTION public.username_available(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.username_available(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.set_username(_u text) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid();
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  IF coalesce(_u, '') !~ '^[A-Za-z0-9_]{3,20}$' THEN RAISE EXCEPTION 'invalid_username'; END IF;
  IF EXISTS (SELECT 1 FROM profiles WHERE lower(username) = lower(_u) AND id <> uid) THEN RAISE EXCEPTION 'username_taken'; END IF;
  BEGIN
    UPDATE profiles SET username = _u WHERE id = uid;
  EXCEPTION WHEN unique_violation THEN RAISE EXCEPTION 'username_taken';
  END;
  RETURN jsonb_build_object('username', _u);
END $$;
REVOKE ALL ON FUNCTION public.set_username(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_username(text) TO authenticated;

-- Friend actions -------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.send_friend_request(_username text) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid(); target uuid; f friendships; n integer;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  IF (SELECT username FROM profiles WHERE id = uid) IS NULL THEN RAISE EXCEPTION 'username_required'; END IF;
  SELECT id INTO target FROM profiles WHERE lower(username) = lower(trim(_username));
  IF target IS NULL OR target = uid THEN RAISE EXCEPTION 'user_not_found'; END IF;
  PERFORM pg_advisory_xact_lock(hashtext('friend:' || uid::text));
  SELECT count(*) INTO n FROM friendships WHERE requester_id = uid AND estado <> 'bloqueada' AND criado_em >= lisbon_day_start();
  SELECT * INTO f FROM friendships WHERE least(requester_id, addressee_id) = least(uid, target)
    AND greatest(requester_id, addressee_id) = greatest(uid, target) FOR UPDATE;
  IF FOUND THEN
    IF f.estado = 'bloqueada' THEN RAISE EXCEPTION 'user_not_found'; END IF;
    IF f.estado = 'aceite' THEN RETURN jsonb_build_object('status', 'already_friends'); END IF;
    IF f.estado = 'pendente' AND f.addressee_id = uid THEN
      UPDATE friendships SET estado = 'aceite', respondido_em = now() WHERE id = f.id;
      RETURN jsonb_build_object('status', 'accepted');
    END IF;
    IF f.estado = 'pendente' THEN RETURN jsonb_build_object('status', 'already_sent'); END IF;
    IF n >= 20 THEN RAISE EXCEPTION 'daily_limit'; END IF;
    UPDATE friendships SET requester_id = uid, addressee_id = target, estado = 'pendente', criado_em = now(), respondido_em = NULL WHERE id = f.id;
    RETURN jsonb_build_object('status', 'sent');
  END IF;
  IF n >= 20 THEN RAISE EXCEPTION 'daily_limit'; END IF;
  INSERT INTO friendships (requester_id, addressee_id) VALUES (uid, target);
  RETURN jsonb_build_object('status', 'sent');
END $$;

CREATE OR REPLACE FUNCTION public.respond_friend_request(_id uuid, _accept boolean) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE friendships SET estado = CASE WHEN _accept THEN 'aceite' ELSE 'recusada' END, respondido_em = now()
    WHERE id = _id AND addressee_id = auth.uid() AND estado = 'pendente';
  IF NOT FOUND THEN RAISE EXCEPTION 'not_found'; END IF;
END $$;

CREATE OR REPLACE FUNCTION public.cancel_friend_request(_id uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  DELETE FROM friendships WHERE id = _id AND requester_id = auth.uid() AND estado = 'pendente';
END $$;

-- Partnerships (declared before remove/block, which end them) ---------------------
CREATE TABLE public.partnerships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_a uuid NOT NULL,
  user_b uuid NOT NULL,
  estado text NOT NULL DEFAULT 'pendente' CHECK (estado IN ('pendente','ativa','terminada')),
  criado_em timestamptz NOT NULL DEFAULT now(),
  aceite_em timestamptz,
  terminada_em timestamptz,
  CHECK (user_a <> user_b)
);
CREATE UNIQUE INDEX partnerships_active_a ON public.partnerships (user_a) WHERE estado = 'ativa';
CREATE UNIQUE INDEX partnerships_active_b ON public.partnerships (user_b) WHERE estado = 'ativa';
CREATE UNIQUE INDEX partnerships_open_pair ON public.partnerships (least(user_a, user_b), greatest(user_a, user_b)) WHERE estado IN ('pendente','ativa');
GRANT SELECT ON public.partnerships TO authenticated;
GRANT ALL ON public.partnerships TO service_role;
ALTER TABLE public.partnerships ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own partnerships select" ON public.partnerships FOR SELECT TO authenticated USING (auth.uid() IN (user_a, user_b));

-- One active partnership per person across both columns.
CREATE OR REPLACE FUNCTION public.partnerships_one_active() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.estado = 'ativa' AND EXISTS (SELECT 1 FROM partnerships p WHERE p.estado = 'ativa' AND p.id <> NEW.id
      AND (p.user_a IN (NEW.user_a, NEW.user_b) OR p.user_b IN (NEW.user_a, NEW.user_b))) THEN
    RAISE EXCEPTION 'already_partnered';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER partnerships_one_active BEFORE INSERT OR UPDATE OF estado ON public.partnerships FOR EACH ROW EXECUTE FUNCTION public.partnerships_one_active();

CREATE OR REPLACE FUNCTION public.end_partnerships_between(_a uuid, _b uuid) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE partnerships SET estado = 'terminada', terminada_em = now()
  WHERE estado IN ('pendente','ativa') AND least(user_a, user_b) = least(_a, _b) AND greatest(user_a, user_b) = greatest(_a, _b) $$;
REVOKE ALL ON FUNCTION public.end_partnerships_between(uuid, uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.remove_friend(_user uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid();
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  DELETE FROM friendships WHERE estado = 'aceite'
    AND least(requester_id, addressee_id) = least(uid, _user) AND greatest(requester_id, addressee_id) = greatest(uid, _user);
  PERFORM end_partnerships_between(uid, _user);
END $$;

CREATE OR REPLACE FUNCTION public.block_user(_user uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid(); existing friendships;
BEGIN
  IF uid IS NULL OR _user IS NULL OR _user = uid THEN RAISE EXCEPTION 'invalid'; END IF;
  SELECT * INTO existing FROM friendships WHERE least(requester_id, addressee_id) = least(uid, _user)
    AND greatest(requester_id, addressee_id) = greatest(uid, _user) FOR UPDATE;
  IF FOUND AND existing.estado = 'bloqueada' AND existing.requester_id <> uid THEN
    RETURN; -- already blocked by the other person; keep their block
  END IF;
  DELETE FROM friendships WHERE least(requester_id, addressee_id) = least(uid, _user) AND greatest(requester_id, addressee_id) = greatest(uid, _user);
  INSERT INTO friendships (requester_id, addressee_id, estado, respondido_em) VALUES (uid, _user, 'bloqueada', now());
  PERFORM end_partnerships_between(uid, _user);
END $$;

CREATE OR REPLACE FUNCTION public.unblock_user(_user uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  DELETE FROM friendships WHERE requester_id = auth.uid() AND addressee_id = _user AND estado = 'bloqueada';
END $$;

CREATE OR REPLACE FUNCTION public.relation_with(_uid uuid, _other uuid) RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT coalesce((SELECT CASE WHEN f.estado = 'aceite' THEN 'friend'
                               WHEN f.estado = 'pendente' AND f.requester_id = _uid THEN 'outgoing'
                               WHEN f.estado = 'pendente' THEN 'incoming' ELSE 'none' END
    FROM friendships f WHERE least(f.requester_id, f.addressee_id) = least(_uid, _other)
      AND greatest(f.requester_id, f.addressee_id) = greatest(_uid, _other)), 'none') $$;
REVOKE ALL ON FUNCTION public.relation_with(uuid, uuid) FROM PUBLIC, anon, authenticated;

-- Search returns only username + avatar (never email), hides blocked users.
CREATE OR REPLACE FUNCTION public.search_users(_q text) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT coalesce(jsonb_agg(jsonb_build_object('id', id, 'username', username, 'avatar', avatar, 'relation', relation_with(auth.uid(), id))), '[]'::jsonb)
  FROM (SELECT p.id, p.username, p.avatar FROM profiles p
        WHERE auth.uid() IS NOT NULL AND length(trim(coalesce(_q, ''))) >= 2 AND p.username IS NOT NULL AND p.id <> auth.uid()
          AND left(lower(p.username), length(trim(_q))) = lower(trim(_q))
          AND NOT blocked_between(auth.uid(), p.id)
        ORDER BY (lower(p.username) = lower(trim(_q))) DESC, length(p.username), p.username
        LIMIT 10) s $$;

CREATE OR REPLACE FUNCTION public.user_by_username(_u text) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object('id', p.id, 'username', p.username, 'avatar', p.avatar, 'relation', relation_with(auth.uid(), p.id), 'me', p.id = auth.uid())
  FROM profiles p WHERE auth.uid() IS NOT NULL AND lower(p.username) = lower(trim(_u)) AND NOT blocked_between(auth.uid(), p.id) $$;

CREATE OR REPLACE FUNCTION public.my_friends() RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid();
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  RETURN jsonb_build_object(
    'friends', coalesce((SELECT jsonb_agg(CASE WHEN p.visibilidade_perfil = 'privado' THEN mini_card(p.id) || jsonb_build_object('privado', true) ELSE social_card(p.id) END ORDER BY lower(p.username))
      FROM friendships f JOIN profiles p ON p.id = CASE WHEN f.requester_id = uid THEN f.addressee_id ELSE f.requester_id END
      WHERE f.estado = 'aceite' AND uid IN (f.requester_id, f.addressee_id)), '[]'::jsonb),
    'incoming', coalesce((SELECT jsonb_agg(jsonb_build_object('id', f.id, 'user', mini_card(f.requester_id), 'at', f.criado_em) ORDER BY f.criado_em DESC)
      FROM friendships f WHERE f.addressee_id = uid AND f.estado = 'pendente'), '[]'::jsonb),
    'outgoing', coalesce((SELECT jsonb_agg(jsonb_build_object('id', f.id, 'user', mini_card(f.addressee_id), 'at', f.criado_em) ORDER BY f.criado_em DESC)
      FROM friendships f WHERE f.requester_id = uid AND f.estado = 'pendente'), '[]'::jsonb),
    'blocked', coalesce((SELECT jsonb_agg(mini_card(f.addressee_id)) FROM friendships f WHERE f.requester_id = uid AND f.estado = 'bloqueada'), '[]'::jsonb),
    'sent_today', (SELECT count(*) FROM friendships WHERE requester_id = uid AND estado <> 'bloqueada' AND criado_em >= lisbon_day_start()));
END $$;

CREATE OR REPLACE FUNCTION public.friend_profile(_user uuid) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid();
BEGIN
  IF uid IS NULL OR NOT friends_between(uid, _user) THEN RAISE EXCEPTION 'not_found'; END IF;
  IF (SELECT visibilidade_perfil FROM profiles WHERE id = _user) = 'privado' THEN
    RETURN mini_card(_user) || jsonb_build_object('privado', true);
  END IF;
  RETURN social_card(_user) || jsonb_build_object('badges',
    coalesce((SELECT jsonb_agg(jsonb_build_object('id', a.achievement_id, 'icon', c.icon) ORDER BY a.unlocked_at)
      FROM user_achievements a JOIN achievement_catalog c ON c.id = a.achievement_id WHERE a.user_id = _user), '[]'::jsonb));
END $$;

-- Weekly rewards (declared before leaderboard, which reports them) -------------------
CREATE TABLE public.weekly_rewards (
  user_id uuid NOT NULL,
  semana_inicio date NOT NULL,
  lugar integer NOT NULL CHECK (lugar BETWEEN 1 AND 3),
  moedas integer NOT NULL,
  participantes integer NOT NULL,
  criado_em timestamptz NOT NULL DEFAULT now(),
  visto_em timestamptz,
  PRIMARY KEY (user_id, semana_inicio)
);
GRANT SELECT ON public.weekly_rewards TO authenticated;
GRANT ALL ON public.weekly_rewards TO service_role;
ALTER TABLE public.weekly_rewards ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own weekly rewards select" ON public.weekly_rewards FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.leaderboard(_metric text DEFAULT 'xp', _offset integer DEFAULT 0) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid(); w date := lisbon_week(greatest(least(coalesce(_offset, 0), 1), 0)); res jsonb;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  WITH ppl AS (
    SELECT p.id, p.username, p.avatar, p.nivel, p.streak_atual FROM profiles p
    WHERE p.mostrar_nos_rankings AND p.username IS NOT NULL AND (p.id = uid OR friends_between(uid, p.id))
  ), s AS (
    SELECT ppl.*, (SELECT coalesce(sum(delta), 0) FROM xp_activity x WHERE x.user_id = ppl.id AND x.day BETWEEN w AND w + 6)::int AS xp,
      (SELECT count(*) FROM daily_summaries d WHERE d.user_id = ppl.id AND d.cumprido AND d.data BETWEEN w AND w + 6)::int AS dias
    FROM ppl
  ), r AS (
    SELECT s.*, rank() OVER (ORDER BY CASE _metric WHEN 'dias' THEN s.dias WHEN 'streak' THEN s.streak_atual ELSE s.xp END DESC) AS pos FROM s
  )
  SELECT coalesce(jsonb_agg(jsonb_build_object('id', id, 'username', username, 'avatar', avatar, 'nivel', nivel, 'streak', streak_atual,
    'xp', xp, 'dias', dias, 'pos', pos, 'me', id = uid) ORDER BY pos, lower(username)), '[]'::jsonb) INTO res FROM r;
  RETURN jsonb_build_object('week', w, 'rows', res,
    'me_hidden', NOT (SELECT mostrar_nos_rankings FROM profiles WHERE id = uid),
    'reward', (SELECT jsonb_build_object('lugar', lugar, 'moedas', moedas) FROM weekly_rewards WHERE user_id = uid AND semana_inicio = w));
END $$;

-- Weekly ranking reward: top 3 of last week's friend XP ranking, only with >=3 qualified participants (>=1 completed day each).
CREATE OR REPLACE FUNCTION public.settle_weekly_reward(_uid uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE w date := lisbon_week(1); total integer; my_pos integer; coins integer; ins integer;
BEGIN
  IF EXISTS (SELECT 1 FROM weekly_rewards WHERE user_id = _uid AND semana_inicio = w) THEN RETURN; END IF;
  IF NOT coalesce((SELECT mostrar_nos_rankings FROM profiles WHERE id = _uid), false) THEN RETURN; END IF;
  WITH ppl AS (
    SELECT p.id FROM profiles p WHERE p.mostrar_nos_rankings AND p.username IS NOT NULL AND (p.id = _uid OR friends_between(_uid, p.id))
  ), q AS (
    SELECT ppl.id, (SELECT coalesce(sum(delta), 0) FROM xp_activity x WHERE x.user_id = ppl.id AND x.day BETWEEN w AND w + 6) AS xp
    FROM ppl WHERE EXISTS (SELECT 1 FROM daily_summaries d WHERE d.user_id = ppl.id AND d.cumprido AND d.data BETWEEN w AND w + 6)
  ), r AS (SELECT id, row_number() OVER (ORDER BY xp DESC, id) AS pos, count(*) OVER () AS n FROM q)
  SELECT pos, n INTO my_pos, total FROM r WHERE id = _uid;
  IF my_pos IS NULL OR total < 3 OR my_pos > 3 THEN RETURN; END IF;
  coins := CASE my_pos WHEN 1 THEN 50 WHEN 2 THEN 30 ELSE 20 END;
  INSERT INTO weekly_rewards (user_id, semana_inicio, lugar, moedas, participantes) VALUES (_uid, w, my_pos, coins, total) ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS ins = ROW_COUNT;
  IF ins = 1 THEN PERFORM add_coins(_uid, coins, 'ranking', 'ranking', 'week', w::text, 'ranking:' || w::text); END IF;
END $$;
REVOKE ALL ON FUNCTION public.settle_weekly_reward(uuid) FROM PUBLIC, anon, authenticated;

-- Feed -------------------------------------------------------------------------
CREATE TABLE public.feed_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  tipo text NOT NULL CHECK (tipo IN ('nivel','streak','objetivo','duo')),
  dados jsonb NOT NULL DEFAULT '{}'::jsonb,
  ref text,
  criado_em timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX feed_events_user_idx ON public.feed_events (user_id, criado_em DESC);
GRANT SELECT (id, user_id, tipo, dados, criado_em) ON public.feed_events TO authenticated;
GRANT ALL ON public.feed_events TO service_role;
ALTER TABLE public.feed_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "feed visible to author and friends" ON public.feed_events FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_my_friend(user_id));

CREATE TABLE public.feed_reactions (
  event_id uuid NOT NULL REFERENCES public.feed_events(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  emoji text NOT NULL CHECK (emoji IN ('👏','🔥','💪','🎉')),
  criado_em timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (event_id, user_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.feed_reactions TO authenticated;
GRANT ALL ON public.feed_reactions TO service_role;
ALTER TABLE public.feed_reactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "reactions own select" ON public.feed_reactions FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "reactions insert on visible events" ON public.feed_reactions FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.feed_events e WHERE e.id = event_id AND (e.user_id = auth.uid() OR public.is_my_friend(e.user_id))));
CREATE POLICY "reactions own update" ON public.feed_reactions FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.feed_events e WHERE e.id = event_id AND (e.user_id = auth.uid() OR public.is_my_friend(e.user_id))));
CREATE POLICY "reactions own delete" ON public.feed_reactions FOR DELETE TO authenticated USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.get_feed() RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid();
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  RETURN coalesce((SELECT jsonb_agg(x ORDER BY (x->>'at') DESC) FROM (
    SELECT jsonb_build_object('id', e.id, 'tipo', e.tipo, 'dados', e.dados, 'at', e.criado_em, 'user', mini_card(e.user_id), 'me', e.user_id = uid,
      'reactions', coalesce((SELECT jsonb_object_agg(emoji, n) FROM (SELECT emoji, count(*) n FROM feed_reactions r WHERE r.event_id = e.id GROUP BY emoji) z), '{}'::jsonb),
      'mine', (SELECT emoji FROM feed_reactions r WHERE r.event_id = e.id AND r.user_id = uid)) AS x
    FROM feed_events e
    WHERE (e.user_id = uid OR friends_between(uid, e.user_id)) AND e.criado_em > now() - interval '30 days'
    ORDER BY e.criado_em DESC LIMIT 60) s), '[]'::jsonb);
END $$;

CREATE OR REPLACE FUNCTION public.feed_on_profile() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE m integer;
BEGIN
  IF NEW.nivel > OLD.nivel AND NOT EXISTS (SELECT 1 FROM feed_events WHERE user_id = NEW.id AND tipo = 'nivel' AND ref = NEW.nivel::text) THEN
    INSERT INTO feed_events (user_id, tipo, dados, ref) VALUES (NEW.id, 'nivel', jsonb_build_object('nivel', NEW.nivel), NEW.nivel::text);
  END IF;
  FOREACH m IN ARRAY ARRAY[7, 30, 100] LOOP
    IF OLD.streak_atual < m AND NEW.streak_atual >= m
       AND NOT EXISTS (SELECT 1 FROM feed_events WHERE user_id = NEW.id AND tipo = 'streak' AND ref = m::text AND criado_em > now() - interval '3 days') THEN
      INSERT INTO feed_events (user_id, tipo, dados, ref) VALUES (NEW.id, 'streak', jsonb_build_object('dias', m), m::text);
    END IF;
  END LOOP;
  RETURN NEW;
END $$;
CREATE TRIGGER feed_on_profile AFTER UPDATE OF nivel, streak_atual ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.feed_on_profile();

CREATE OR REPLACE FUNCTION public.feed_on_goal() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF OLD.concluido_em IS NULL AND NEW.concluido_em IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM feed_events WHERE user_id = NEW.user_id AND tipo = 'objetivo' AND ref = NEW.id::text) THEN
    INSERT INTO feed_events (user_id, tipo, dados, ref) VALUES (NEW.user_id, 'objetivo', jsonb_build_object('tamanho', NEW.tamanho), NEW.id::text);
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER feed_on_goal AFTER UPDATE OF concluido_em ON public.goals FOR EACH ROW EXECUTE FUNCTION public.feed_on_goal();
REVOKE ALL ON FUNCTION public.feed_on_profile() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.feed_on_goal() FROM PUBLIC, anon, authenticated;

-- Partner actions ----------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.my_partner(_uid uuid) RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT CASE WHEN user_a = _uid THEN user_b ELSE user_a END FROM partnerships WHERE estado = 'ativa' AND _uid IN (user_a, user_b) LIMIT 1 $$;
REVOKE ALL ON FUNCTION public.my_partner(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.invite_partner(_user uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid();
BEGIN
  IF uid IS NULL OR NOT friends_between(uid, _user) THEN RAISE EXCEPTION 'not_friends'; END IF;
  IF my_partner(uid) IS NOT NULL OR my_partner(_user) IS NOT NULL THEN RAISE EXCEPTION 'already_partnered'; END IF;
  INSERT INTO partnerships (user_a, user_b) VALUES (uid, _user);
EXCEPTION WHEN unique_violation THEN RAISE EXCEPTION 'already_invited';
END $$;

CREATE OR REPLACE FUNCTION public.respond_partner(_id uuid, _accept boolean) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid(); p partnerships;
BEGIN
  SELECT * INTO p FROM partnerships WHERE id = _id AND user_b = uid AND estado = 'pendente' FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'not_found'; END IF;
  PERFORM pg_advisory_xact_lock(hashtext('partner'));
  IF _accept THEN
    IF NOT friends_between(p.user_a, p.user_b) THEN RAISE EXCEPTION 'not_friends'; END IF;
    UPDATE partnerships SET estado = 'ativa', aceite_em = now() WHERE id = _id;
    UPDATE partnerships SET estado = 'terminada', terminada_em = now()
      WHERE estado = 'pendente' AND id <> _id AND (user_a IN (p.user_a, p.user_b) OR user_b IN (p.user_a, p.user_b));
  ELSE
    UPDATE partnerships SET estado = 'terminada', terminada_em = now() WHERE id = _id;
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.end_partnership(_id uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE partnerships SET estado = 'terminada', terminada_em = now()
    WHERE id = _id AND auth.uid() IN (user_a, user_b) AND estado IN ('pendente','ativa');
END $$;

CREATE TABLE public.nudges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  from_user uuid NOT NULL,
  to_user uuid NOT NULL,
  tipo text NOT NULL CHECK (tipo IN ('empurrao','high_five')),
  criado_em timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX nudges_to_idx ON public.nudges (to_user, criado_em DESC);
GRANT SELECT ON public.nudges TO authenticated;
GRANT ALL ON public.nudges TO service_role;
ALTER TABLE public.nudges ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own nudges select" ON public.nudges FOR SELECT TO authenticated USING (auth.uid() IN (from_user, to_user));

CREATE OR REPLACE FUNCTION public.send_nudge(_tipo text) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid(); partner uuid; card jsonb; n integer;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  IF _tipo NOT IN ('empurrao','high_five') THEN RAISE EXCEPTION 'invalid'; END IF;
  partner := my_partner(uid);
  IF partner IS NULL THEN RAISE EXCEPTION 'no_partner'; END IF;
  PERFORM pg_advisory_xact_lock(hashtext('nudge:' || uid::text));
  SELECT count(*) INTO n FROM nudges WHERE from_user = uid AND to_user = partner AND criado_em >= lisbon_day_start();
  IF n >= 3 THEN RAISE EXCEPTION 'daily_limit'; END IF;
  IF _tipo = 'empurrao' THEN
    card := social_card(partner);
    IF (card->>'cumprido_hoje')::boolean OR (card->>'livre_hoje')::boolean THEN RAISE EXCEPTION 'partner_done'; END IF;
  END IF;
  INSERT INTO nudges (from_user, to_user, tipo) VALUES (uid, partner, _tipo);
  RETURN jsonb_build_object('left', 3 - n - 1);
END $$;

CREATE TABLE public.duo_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  partnership_id uuid NOT NULL REFERENCES public.partnerships(id) ON DELETE CASCADE,
  semana_inicio date NOT NULL,
  user_a uuid NOT NULL,
  user_b uuid NOT NULL,
  dias_a integer NOT NULL,
  dias_b integer NOT NULL,
  conseguido boolean NOT NULL,
  criado_em timestamptz NOT NULL DEFAULT now(),
  UNIQUE (partnership_id, semana_inicio)
);
GRANT SELECT ON public.duo_results TO authenticated;
GRANT ALL ON public.duo_results TO service_role;
ALTER TABLE public.duo_results ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own duo results select" ON public.duo_results FOR SELECT TO authenticated USING (auth.uid() IN (user_a, user_b));

-- Duo challenge: both reach the streak minimum on >=5 of 7 days last week -> +100 XP each, once.
CREATE OR REPLACE FUNCTION public.duo_settle(_uid uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE w date := lisbon_week(1); p partnerships; da integer; db integer; ok boolean; newid uuid;
BEGIN
  FOR p IN SELECT * FROM partnerships WHERE _uid IN (user_a, user_b) AND aceite_em IS NOT NULL
      AND (aceite_em AT TIME ZONE 'Europe/Lisbon')::date <= w + 6
      AND (terminada_em IS NULL OR (terminada_em AT TIME ZONE 'Europe/Lisbon')::date > w + 6) LOOP
    SELECT count(*) INTO da FROM daily_summaries WHERE user_id = p.user_a AND cumprido AND data BETWEEN w AND w + 6;
    SELECT count(*) INTO db FROM daily_summaries WHERE user_id = p.user_b AND cumprido AND data BETWEEN w AND w + 6;
    ok := da >= 5 AND db >= 5;
    newid := NULL;
    INSERT INTO duo_results (partnership_id, semana_inicio, user_a, user_b, dias_a, dias_b, conseguido)
      VALUES (p.id, w, p.user_a, p.user_b, da, db, ok) ON CONFLICT DO NOTHING RETURNING id INTO newid;
    IF newid IS NOT NULL AND ok THEN
      PERFORM apply_xp(p.user_a, 100);
      PERFORM apply_xp(p.user_b, 100);
      INSERT INTO feed_events (user_id, tipo, dados, ref) VALUES
        (p.user_a, 'duo', '{}'::jsonb, newid::text), (p.user_b, 'duo', '{}'::jsonb, newid::text);
    END IF;
  END LOOP;
END $$;
REVOKE ALL ON FUNCTION public.duo_settle(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.partner_status() RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid(); p partnerships; other uuid; w date := lisbon_week();
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  SELECT * INTO p FROM partnerships WHERE estado = 'ativa' AND uid IN (user_a, user_b) LIMIT 1;
  other := CASE WHEN p.user_a = uid THEN p.user_b ELSE p.user_a END;
  RETURN jsonb_build_object(
    'me', social_card(uid),
    'partnership', CASE WHEN p.id IS NULL THEN NULL ELSE jsonb_build_object('id', p.id, 'desde', p.aceite_em) END,
    'partner', CASE WHEN p.id IS NULL THEN NULL ELSE social_card(other) END,
    'week', w,
    'nudges_left', CASE WHEN p.id IS NULL THEN 0 ELSE 3 - (SELECT count(*) FROM nudges WHERE from_user = uid AND to_user = other AND criado_em >= lisbon_day_start()) END,
    'incoming', coalesce((SELECT jsonb_agg(jsonb_build_object('id', x.id, 'user', mini_card(x.user_a))) FROM partnerships x WHERE x.user_b = uid AND x.estado = 'pendente'), '[]'::jsonb),
    'outgoing', coalesce((SELECT jsonb_agg(jsonb_build_object('id', x.id, 'user', mini_card(x.user_b))) FROM partnerships x WHERE x.user_a = uid AND x.estado = 'pendente'), '[]'::jsonb),
    'last_duo', (SELECT jsonb_build_object('week', d.semana_inicio, 'ok', d.conseguido) FROM duo_results d WHERE uid IN (d.user_a, d.user_b) ORDER BY d.semana_inicio DESC LIMIT 1));
END $$;

-- AI coach ----------------------------------------------------------------------
CREATE TABLE public.ai_usage (
  user_id uuid NOT NULL,
  data date NOT NULL,
  acao text NOT NULL CHECK (acao IN ('chat','suggest','review')),
  contagem integer NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, data, acao)
);
GRANT SELECT ON public.ai_usage TO authenticated;
GRANT ALL ON public.ai_usage TO service_role;
ALTER TABLE public.ai_usage ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own ai usage select" ON public.ai_usage FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE TABLE public.ai_conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE,
  criado_em timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, DELETE ON public.ai_conversations TO authenticated;
GRANT ALL ON public.ai_conversations TO service_role;
ALTER TABLE public.ai_conversations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own ai conversations select" ON public.ai_conversations FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "own ai conversations delete" ON public.ai_conversations FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE TABLE public.ai_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.ai_conversations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  role text NOT NULL CHECK (role IN ('user','assistant')),
  conteudo text NOT NULL,
  criado_em timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ai_messages_user_idx ON public.ai_messages (user_id, criado_em DESC);
GRANT SELECT, DELETE ON public.ai_messages TO authenticated;
GRANT ALL ON public.ai_messages TO service_role;
ALTER TABLE public.ai_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own ai messages select" ON public.ai_messages FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "own ai messages delete" ON public.ai_messages FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE TABLE public.ai_weekly_reviews (
  user_id uuid NOT NULL,
  semana_inicio date NOT NULL,
  conteudo jsonb NOT NULL,
  idioma text NOT NULL DEFAULT 'pt-PT',
  criado_em timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, semana_inicio)
);
GRANT SELECT, DELETE ON public.ai_weekly_reviews TO authenticated;
GRANT ALL ON public.ai_weekly_reviews TO service_role;
ALTER TABLE public.ai_weekly_reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own ai reviews select" ON public.ai_weekly_reviews FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "own ai reviews delete" ON public.ai_weekly_reviews FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Single place for coach limits (future Premium can change these values).
CREATE OR REPLACE FUNCTION public.ai_limits() RETURNS jsonb
LANGUAGE sql IMMUTABLE SET search_path = public AS $$ SELECT '{"chat": 10, "suggest": 5, "review": 1}'::jsonb $$;

CREATE OR REPLACE FUNCTION public.ai_period(_acao text) RETURNS date
LANGUAGE sql STABLE SET search_path = public AS $$
  SELECT CASE WHEN _acao = 'review' THEN lisbon_week() ELSE local_today('Europe/Lisbon') END $$;

CREATE OR REPLACE FUNCTION public.ai_status() RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid(); lim jsonb := ai_limits();
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  RETURN jsonb_build_object('consent', (SELECT ia_consentimento FROM profiles WHERE id = uid), 'limits', lim,
    'used', jsonb_build_object(
      'chat', coalesce((SELECT contagem FROM ai_usage WHERE user_id = uid AND acao = 'chat' AND data = ai_period('chat')), 0),
      'suggest', coalesce((SELECT contagem FROM ai_usage WHERE user_id = uid AND acao = 'suggest' AND data = ai_period('suggest')), 0),
      'review', coalesce((SELECT contagem FROM ai_usage WHERE user_id = uid AND acao = 'review' AND data = ai_period('review')), 0)),
    'review_week', lisbon_week(1));
END $$;

-- Server-only (service_role): consume one unit of quota for a verified user; raises ai_consent / ai_limit.
CREATE OR REPLACE FUNCTION public.ai_consume(_uid uuid, _acao text) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE lim integer := (ai_limits()->>_acao)::int; d date := ai_period(_acao); c integer;
BEGIN
  IF lim IS NULL THEN RAISE EXCEPTION 'invalid'; END IF;
  IF NOT coalesce((SELECT ia_consentimento FROM profiles WHERE id = _uid), false) THEN RAISE EXCEPTION 'ai_consent'; END IF;
  INSERT INTO ai_usage (user_id, data, acao, contagem) VALUES (_uid, d, _acao, 1)
    ON CONFLICT (user_id, data, acao) DO UPDATE SET contagem = ai_usage.contagem + 1 WHERE ai_usage.contagem < lim
    RETURNING contagem INTO c;
  IF c IS NULL THEN RAISE EXCEPTION 'ai_limit'; END IF;
  RETURN lim - c;
END $$;
CREATE OR REPLACE FUNCTION public.ai_refund(_uid uuid, _acao text) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE ai_usage SET contagem = greatest(contagem - 1, 0) WHERE user_id = _uid AND acao = _acao AND data = ai_period(_acao) $$;
REVOKE ALL ON FUNCTION public.ai_consume(uuid, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.ai_refund(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ai_consume(uuid, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.ai_refund(uuid, text) TO service_role;

-- Server-only: the only data sent to the AI. No email, username or friend data.
CREATE OR REPLACE FUNCTION public.ai_context(_uid uuid) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE p profiles; today date; tasks_json jsonb; goals_json jsonb; week_json jsonb;
BEGIN
  SELECT * INTO p FROM profiles WHERE id = _uid;
  IF NOT FOUND THEN RETURN NULL; END IF;
  today := local_today(p.fuso_horario);
  WITH d AS (SELECT gs::date AS dia FROM generate_series(today - 28, today - 1, interval '1 day') gs),
  t AS (SELECT t.*, c.nome AS cat FROM tasks t LEFT JOIN categories c ON c.id = t.category_id WHERE t.user_id = _uid AND t.ativa),
  s AS (
    SELECT t.id, d.dia, EXISTS (SELECT 1 FROM task_completions x WHERE x.task_id = t.id AND x.data = d.dia) AS done
    FROM t JOIN d ON d.dia >= (t.criado_em AT TIME ZONE p.fuso_horario)::date
     AND ((t.tipo_periodo = 'diaria' AND extract(dow FROM d.dia)::smallint = ANY(t.dias_da_semana))
       OR (t.modo_recorrencia = 'dia_do_mes' AND is_month_day(d.dia, t.dias_do_mes)))
  )
  SELECT coalesce(jsonb_agg(jsonb_build_object(
      'titulo', t.titulo, 'categoria', t.cat, 'tipo', t.tipo_periodo, 'recorrencia', t.modo_recorrencia,
      'dias_semana', t.dias_da_semana, 'vezes', t.meta_vezes, 'dias_do_mes', t.dias_do_mes, 'dificuldade', t.dificuldade,
      'taxa_28d', CASE WHEN t.modo_recorrencia = 'x_por_periodo' THEN
          least(100, round(100.0 * (SELECT count(*) FROM task_completions x WHERE x.task_id = t.id AND x.data >= today - 28)
            / greatest(1, coalesce(t.meta_vezes, 1) * CASE WHEN t.tipo_periodo = 'semanal' THEN 4 ELSE 1 END)))
        ELSE (SELECT round(100.0 * count(*) FILTER (WHERE done) / nullif(count(*), 0)) FROM s WHERE s.id = t.id) END,
      'dias_com_mais_falhas', (SELECT coalesce(jsonb_agg(dw), '[]'::jsonb) FROM (
          SELECT extract(dow FROM s.dia)::int AS dw FROM s WHERE s.id = t.id AND NOT s.done
          GROUP BY 1 ORDER BY count(*) DESC LIMIT 2) f)
    ) ORDER BY t.criado_em), '[]'::jsonb) INTO tasks_json FROM t;

  SELECT coalesce(jsonb_agg(jsonb_build_object('titulo', g.titulo, 'prazo', g.prazo, 'tamanho', g.tamanho,
      'progresso', CASE WHEN g.modo_progresso = 'numerico' AND coalesce(g.valor_alvo, 0) > 0 THEN least(100, round(100 * g.valor_atual / g.valor_alvo))
        ELSE (SELECT round(100.0 * count(*) FILTER (WHERE m.concluido) / nullif(count(*), 0)) FROM goal_milestones m WHERE m.goal_id = g.id) END)
    ORDER BY g.prazo NULLS LAST), '[]'::jsonb) INTO goals_json
  FROM goals g WHERE g.user_id = _uid AND g.estado = 'ativo';

  SELECT coalesce(jsonb_agg(jsonb_build_object('dia_semana', extract(dow FROM gs)::int,
      'cumprido', coalesce((SELECT cumprido FROM daily_summaries ds WHERE ds.user_id = _uid AND ds.data = gs::date), false),
      'devidas', tasks_due_count(_uid, gs::date, p.fuso_horario)) ORDER BY gs), '[]'::jsonb) INTO week_json
  FROM generate_series(today - 7, today - 1, interval '1 day') gs;

  RETURN jsonb_build_object('idioma', p.idioma, 'nivel', p.nivel, 'streak', p.streak_atual, 'recorde', p.streak_recorde,
    'streak_partida', p.streak_atual = 0 AND p.streak_recorde > 0, 'minimo_streak', p.minimo_streak,
    'hoje_dia_semana', extract(dow FROM today)::int, 'tarefas', tasks_json, 'objetivos', goals_json, 'ultimos_7_dias', week_json);
END $$;
REVOKE ALL ON FUNCTION public.ai_context(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ai_context(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.set_ai_consent(_on boolean, _delete_history boolean DEFAULT false) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid();
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  UPDATE profiles SET ia_consentimento = _on, ia_consentimento_em = CASE WHEN _on THEN now() ELSE ia_consentimento_em END WHERE id = uid;
  IF _delete_history THEN
    DELETE FROM ai_conversations WHERE user_id = uid;
    DELETE FROM ai_weekly_reviews WHERE user_id = uid;
  END IF;
END $$;

-- Social sync on app open: settle last week's duo and ranking rewards; report unseen reward.
CREATE OR REPLACE FUNCTION public.social_sync() RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid();
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  PERFORM duo_settle(uid);
  PERFORM settle_weekly_reward(uid);
  RETURN jsonb_build_object('reward', (SELECT jsonb_build_object('week', semana_inicio, 'lugar', lugar, 'moedas', moedas)
    FROM weekly_rewards WHERE user_id = uid AND visto_em IS NULL ORDER BY semana_inicio DESC LIMIT 1));
END $$;

CREATE OR REPLACE FUNCTION public.ack_weekly_reward(_week date) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE weekly_rewards SET visto_em = now() WHERE user_id = auth.uid() AND semana_inicio = _week AND visto_em IS NULL $$;

-- Social push notifications (server-only) ------------------------------------------
CREATE OR REPLACE FUNCTION public.social_notifications_due(_now timestamptz DEFAULT now())
RETURNS TABLE(user_id uuid, idioma text, tipo text, referencia text, dia date, payload jsonb)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE r record; lt timestamp; ld date; tm time;
BEGIN
  FOR r IN SELECT s.*, p.fuso_horario, p.idioma AS lang, p.ia_consentimento
           FROM notification_settings s JOIN profiles p ON p.id = s.user_id
           WHERE s.ativo AND EXISTS (SELECT 1 FROM push_subscriptions ps WHERE ps.user_id = s.user_id) LOOP
    lt := _now AT TIME ZONE coalesce(r.fuso_horario, 'Europe/Lisbon');
    ld := lt::date; tm := lt::time;
    CONTINUE WHEN in_quiet_hours(tm, r.silencio_inicio, r.silencio_fim);
    IF r.amizades THEN
      RETURN QUERY SELECT r.user_id, r.lang, 'amizade_pedido'::text, f.id::text, ld, jsonb_build_object('from', pr.username)
        FROM friendships f JOIN profiles pr ON pr.id = f.requester_id
        WHERE f.addressee_id = r.user_id AND f.estado = 'pendente' AND f.criado_em > _now - interval '1 day'
          AND NOT EXISTS (SELECT 1 FROM notification_log l WHERE l.user_id = r.user_id AND l.tipo = 'amizade_pedido' AND l.referencia = f.id::text);
      RETURN QUERY SELECT r.user_id, r.lang, 'amizade_aceite'::text, f.id::text, ld, jsonb_build_object('from', pa.username)
        FROM friendships f JOIN profiles pa ON pa.id = f.addressee_id
        WHERE f.requester_id = r.user_id AND f.estado = 'aceite' AND f.respondido_em > _now - interval '1 day'
          AND NOT EXISTS (SELECT 1 FROM notification_log l WHERE l.user_id = r.user_id AND l.tipo = 'amizade_aceite' AND l.referencia = f.id::text);
    END IF;
    IF r.empurroes THEN
      RETURN QUERY SELECT r.user_id, r.lang, n.tipo, n.id::text, ld, jsonb_build_object('from', pf.username)
        FROM nudges n JOIN profiles pf ON pf.id = n.from_user
        WHERE n.to_user = r.user_id AND n.criado_em > _now - interval '3 hours'
          AND NOT EXISTS (SELECT 1 FROM notification_log l WHERE l.user_id = r.user_id AND l.tipo = n.tipo AND l.referencia = n.id::text);
    END IF;
    IF r.revisao_semanal AND r.ia_consentimento AND extract(isodow FROM ld) = 1 AND tm >= r.hora_resumo_manha
       AND NOT EXISTS (SELECT 1 FROM notification_log l WHERE l.user_id = r.user_id AND l.tipo = 'revisao' AND l.data = ld) THEN
      RETURN QUERY SELECT r.user_id, r.lang, 'revisao'::text, ''::text, ld, '{}'::jsonb;
    END IF;
  END LOOP;
END $$;
REVOKE ALL ON FUNCTION public.social_notifications_due(timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.social_notifications_due(timestamptz) TO service_role;

REVOKE ALL ON FUNCTION public.send_friend_request(text), public.respond_friend_request(uuid, boolean), public.cancel_friend_request(uuid),
  public.remove_friend(uuid), public.block_user(uuid), public.unblock_user(uuid), public.search_users(text), public.user_by_username(text),
  public.my_friends(), public.friend_profile(uuid), public.leaderboard(text, integer), public.get_feed(), public.invite_partner(uuid),
  public.respond_partner(uuid, boolean), public.end_partnership(uuid), public.send_nudge(text), public.partner_status(), public.ai_status(),
  public.set_ai_consent(boolean, boolean), public.social_sync(), public.ack_weekly_reward(date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.send_friend_request(text), public.respond_friend_request(uuid, boolean), public.cancel_friend_request(uuid),
  public.remove_friend(uuid), public.block_user(uuid), public.unblock_user(uuid), public.search_users(text), public.user_by_username(text),
  public.my_friends(), public.friend_profile(uuid), public.leaderboard(text, integer), public.get_feed(), public.invite_partner(uuid),
  public.respond_partner(uuid, boolean), public.end_partnership(uuid), public.send_nudge(text), public.partner_status(), public.ai_status(),
  public.set_ai_consent(boolean, boolean), public.social_sync(), public.ack_weekly_reward(date) TO authenticated;
