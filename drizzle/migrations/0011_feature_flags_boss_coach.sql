CREATE TABLE public.feature_flags (
  key text PRIMARY KEY,
  enabled boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.feature_flags TO service_role;
ALTER TABLE public.feature_flags ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Server only" ON public.feature_flags FOR ALL TO service_role USING (true) WITH CHECK (true);

INSERT INTO public.feature_flags (key, enabled) VALUES ('boss', false), ('coach', false);

CREATE OR REPLACE FUNCTION public.feature_on(_key text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$ SELECT coalesce((SELECT enabled FROM feature_flags WHERE key = _key), true) $$;
REVOKE ALL ON FUNCTION public.feature_on(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.feature_on(text) TO service_role;

-- Mirrors src/config/features.ts into the database; called by the scheduled server job only.
CREATE OR REPLACE FUNCTION public.set_feature_flags(_flags jsonb) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path TO 'public'
AS $$
  INSERT INTO feature_flags (key, enabled)
  SELECT e.key, (e.value)::text::boolean FROM jsonb_each(_flags) e WHERE e.key IN ('boss', 'coach') AND jsonb_typeof(e.value) = 'boolean'
  ON CONFLICT (key) DO UPDATE SET enabled = EXCLUDED.enabled, updated_at = now()
  WHERE feature_flags.enabled IS DISTINCT FROM EXCLUDED.enabled
$$;
REVOKE ALL ON FUNCTION public.set_feature_flags(jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.set_feature_flags(jsonb) TO service_role;

CREATE OR REPLACE FUNCTION public.phase4_boss(_uid uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ DECLARE p public.profiles; w date; n integer; r public.weekly_boss_runs; claimed integer; BEGIN IF NOT feature_on('boss') THEN RETURN; END IF; SELECT * INTO p FROM profiles WHERE id=_uid FOR UPDATE; IF NOT FOUND THEN RETURN; END IF; w:=week_start(local_today(p.fuso_horario)); INSERT INTO weekly_boss_runs(user_id,week,boss_id,target) SELECT _uid,w,id,target FROM boss_catalog WHERE active ORDER BY id LIMIT 1 ON CONFLICT DO NOTHING; SELECT * INTO r FROM weekly_boss_runs WHERE user_id=_uid AND week=w FOR UPDATE; IF NOT FOUND OR r.defeated_at IS NOT NULL THEN RETURN; END IF; SELECT count(*) INTO n FROM task_completions WHERE user_id=_uid AND data BETWEEN w AND least(w+6,local_today(p.fuso_horario)); IF n>=r.target THEN UPDATE weekly_boss_runs SET defeated_at=now(),reward_xp=100,reward_coins=50 WHERE user_id=_uid AND week=w AND defeated_at IS NULL; GET DIAGNOSTICS claimed=ROW_COUNT; IF claimed=1 THEN PERFORM apply_xp(_uid,100); PERFORM add_coins(_uid,50,'boss','boss','boss',w::text,'boss:'||w::text); END IF; END IF; END $function$;

CREATE OR REPLACE FUNCTION public.phase4_sync()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ DECLARE uid uuid:=auth.uid(); p public.profiles; d date; BEGIN IF uid IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF; SELECT * INTO p FROM profiles WHERE id=uid FOR UPDATE; d:=local_today(p.fuso_horario); INSERT INTO activity_visits(user_id,day) VALUES(uid,d) ON CONFLICT DO NOTHING; INSERT INTO activity_schedule(user_id,day,task_id,category_id,category_name,period) SELECT uid,d,t.id,t.category_id,c.nome,t.tipo_periodo::text FROM tasks t LEFT JOIN categories c ON c.id=t.category_id WHERE t.user_id=uid AND t.ativa AND (t.criado_em AT TIME ZONE p.fuso_horario)::date<=d AND ((t.tipo_periodo='diaria' AND extract(dow from d)::smallint=ANY(t.dias_da_semana)) OR (t.modo_recorrencia='dia_do_mes' AND is_month_day(d,t.dias_do_mes))) ON CONFLICT DO NOTHING; PERFORM phase4_boss(uid); PERFORM phase4_unlock(uid); RETURN jsonb_build_object('achievements',coalesce((SELECT jsonb_agg(jsonb_build_object('id',achievement_id,'at',unlocked_at)) FROM user_achievements WHERE user_id=uid AND seen_at IS NULL),'[]'::jsonb),'boss',CASE WHEN feature_on('boss') THEN coalesce((SELECT jsonb_agg(week) FROM weekly_boss_runs WHERE user_id=uid AND defeated_at IS NOT NULL AND seen_at IS NULL),'[]'::jsonb) ELSE '[]'::jsonb END); END $function$;

CREATE OR REPLACE FUNCTION public.social_notifications_due(_now timestamp with time zone DEFAULT now())
 RETURNS TABLE(user_id uuid, idioma text, tipo text, referencia text, dia date, payload jsonb)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE r record; lt timestamp; ld date; tm time; coach_on boolean := feature_on('coach');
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
    IF coach_on AND r.revisao_semanal AND r.ia_consentimento AND extract(isodow FROM ld) = 1 AND tm >= r.hora_resumo_manha
       AND NOT EXISTS (SELECT 1 FROM notification_log l WHERE l.user_id = r.user_id AND l.tipo = 'revisao' AND l.data = ld) THEN
      RETURN QUERY SELECT r.user_id, r.lang, 'revisao'::text, ''::text, ld, '{}'::jsonb;
    END IF;
  END LOOP;
END $function$;

CREATE OR REPLACE FUNCTION public.ai_consume(_uid uuid, _acao text)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE lim integer := (ai_limits()->>_acao)::int; d date := ai_period(_acao); c integer;
BEGIN
  IF NOT feature_on('coach') THEN RAISE EXCEPTION 'feature_disabled'; END IF;
  IF lim IS NULL THEN RAISE EXCEPTION 'invalid'; END IF;
  IF NOT coalesce((SELECT ia_consentimento FROM profiles WHERE id = _uid), false) THEN RAISE EXCEPTION 'ai_consent'; END IF;
  INSERT INTO ai_usage (user_id, data, acao, contagem) VALUES (_uid, d, _acao, 1)
    ON CONFLICT (user_id, data, acao) DO UPDATE SET contagem = ai_usage.contagem + 1 WHERE ai_usage.contagem < lim
    RETURNING contagem INTO c;
  IF c IS NULL THEN RAISE EXCEPTION 'ai_limit'; END IF;
  RETURN lim - c;
END $function$;