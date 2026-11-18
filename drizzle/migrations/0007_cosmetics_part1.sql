ALTER TABLE public.shop_items
  ADD COLUMN IF NOT EXISTS raridade text NOT NULL DEFAULT 'comum',
  ADD COLUMN IF NOT EXISTS nivel_minimo integer,
  ADD COLUMN IF NOT EXISTS animada boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS config jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS criado_em timestamptz NOT NULL DEFAULT now();
DO $$ BEGIN
  ALTER TABLE public.shop_items ADD CONSTRAINT shop_items_raridade_chk CHECK (raridade IN ('comum','raro','epico','lendario'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
GRANT SELECT ON public.shop_items TO authenticated;

-- Price constants per rarity (edit to rebalance). ~25-40 coins per day of play.
CREATE OR REPLACE FUNCTION public.cosmetic_price(_r text) RETURNS integer
LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT CASE _r WHEN 'comum' THEN 90 WHEN 'raro' THEN 220 WHEN 'epico' THEN 550 WHEN 'lendario' THEN 1100 END $$;

INSERT INTO public.shop_items (id,categoria,preco,preview,permanente,ativo,ordem,raridade,nivel_minimo,animada,config)
SELECT v.id, v.cat, public.cosmetic_price(v.r), v.prev, true, true, v.ord, v.r, v.lvl, v.anim,
  CASE WHEN v.col IS NULL THEN '{}'::jsonb ELSE jsonb_build_object('collection', v.col) END
FROM (VALUES
('avatar_fox','avatar','🦊','comum',100,NULL::int,false,'animals'),('avatar_wolf','avatar','🐺','comum',101,NULL,false,'animals'),
('avatar_lion','avatar','🦁','raro',102,NULL,false,'animals'),('avatar_tiger','avatar','🐯','comum',103,NULL,false,'animals'),
('avatar_bear','avatar','🐻','comum',104,NULL,false,'animals'),('avatar_panda','avatar','🐼','comum',105,NULL,false,'animals'),
('avatar_owl','avatar','🦉','raro',106,NULL,false,'animals'),('avatar_eagle','avatar','🦅','raro',107,NULL,false,'animals'),
('avatar_dragon_green','avatar','🐉','epico',108,NULL,false,'animals'),('avatar_octopus','avatar','🐙','comum',109,NULL,false,'animals'),
('avatar_shark','avatar','🦈','raro',110,NULL,false,'animals'),('avatar_turtle','avatar','🐢','comum',111,NULL,false,'animals'),
('avatar_butterfly','avatar','🦋','comum',112,NULL,false,'animals'),('avatar_bee','avatar','🐝','comum',113,NULL,false,'animals'),
('avatar_mage','avatar','🧙','raro',114,NULL,false,'fantasy'),('avatar_elf','avatar','🧝','comum',115,NULL,false,'fantasy'),
('avatar_ninja','avatar','🥷','raro',116,NULL,false,'fantasy'),('avatar_fairy','avatar','🧚','comum',117,NULL,false,'fantasy'),
('avatar_merfolk','avatar','🧜','comum',118,NULL,false,'fantasy'),('avatar_wand','avatar','🪄','raro',119,NULL,false,'fantasy'),
('avatar_orb','avatar','🔮','raro',120,NULL,false,'fantasy'),('avatar_shield','avatar','🛡️','raro',121,NULL,false,'fantasy'),
('avatar_rocket','avatar','🚀','raro',122,NULL,false,'space'),('avatar_ufo','avatar','🛸','comum',123,NULL,false,'space'),
('avatar_moon','avatar','🌙','comum',124,NULL,false,'space'),('avatar_comet','avatar','☄️','comum',125,NULL,false,'space'),
('avatar_planet','avatar','🪐','raro',126,NULL,false,'space'),('avatar_galaxy','avatar','🌌','epico',127,NULL,false,'space'),
('avatar_star','avatar','⭐','comum',128,NULL,false,'space'),('avatar_shooting_star','avatar','🌠','raro',129,NULL,false,'space'),
('avatar_satellite','avatar','🛰️','comum',130,NULL,false,'space'),
('avatar_pine','avatar','🌲','comum',131,NULL,false,'nature'),('avatar_cactus','avatar','🌵','comum',132,NULL,false,'nature'),
('avatar_wave','avatar','🌊','comum',133,NULL,false,'nature'),('avatar_volcano','avatar','🌋','raro',134,NULL,false,'nature'),
('avatar_mushroom','avatar','🍄','comum',135,NULL,false,'nature'),('avatar_blossom','avatar','🌸','comum',136,NULL,false,'nature'),
('avatar_sunflower','avatar','🌻','comum',137,NULL,false,'nature'),('avatar_clover','avatar','🍀','comum',138,NULL,false,'nature'),
('avatar_rainbow','avatar','🌈','raro',139,NULL,false,'nature'),('avatar_mountain','avatar','⛰️','comum',140,NULL,false,'nature'),
('avatar_bolt','avatar','⚡','raro',141,NULL,false,'energy'),('avatar_flame','avatar','🔥','raro',142,NULL,false,'energy'),
('avatar_gem','avatar','💎','epico',143,NULL,false,'energy'),('avatar_trophy','avatar','🏆','epico',144,NULL,false,'energy'),
('avatar_medal','avatar','🥇','raro',145,NULL,false,'energy'),('avatar_target','avatar','🎯','comum',146,NULL,false,'energy'),
('avatar_bike','avatar','🚲','comum',147,NULL,false,'energy'),('avatar_soccer','avatar','⚽','comum',148,NULL,false,'energy'),
('avatar_basketball','avatar','🏀','comum',149,NULL,false,'energy'),('avatar_guitar','avatar','🎸','comum',150,NULL,false,'energy'),
('avatar_pizza','avatar','🍕','comum',151,NULL,false,'fun'),('avatar_burger','avatar','🍔','comum',152,NULL,false,'fun'),
('avatar_taco','avatar','🌮','comum',153,NULL,false,'fun'),('avatar_donut','avatar','🍩','comum',154,NULL,false,'fun'),
('avatar_melon','avatar','🍉','comum',155,NULL,false,'fun'),('avatar_avocado','avatar','🥑','comum',156,NULL,false,'fun'),
('avatar_coffee','avatar','☕','comum',157,NULL,false,'fun'),('avatar_gamepad','avatar','🎮','raro',158,NULL,false,'fun'),
('avatar_headphones','avatar','🎧','comum',159,NULL,false,'fun'),('avatar_robot','avatar','🤖','raro',160,NULL,false,'fun'),
('frame_double','moldura','double','comum',100,NULL,false,NULL),('frame_silver','moldura','silver','comum',101,NULL,false,NULL),
('frame_emerald','moldura','emerald','comum',102,NULL,false,NULL),('frame_sapphire','moldura','sapphire','comum',103,NULL,false,NULL),
('frame_ruby','moldura','ruby','comum',104,NULL,false,NULL),('frame_obsidian','moldura','obsidian','raro',105,NULL,false,NULL),
('frame_dotted','moldura','dotted','comum',106,NULL,false,NULL),('frame_ocean','moldura','ocean','raro',107,NULL,true,NULL),
('frame_ice','moldura','ice','epico',108,NULL,true,NULL),('frame_electric','moldura','electric','epico',109,NULL,true,NULL),
('frame_forest','moldura','forest','epico',110,NULL,true,NULL),('frame_sakura','moldura','sakura','epico',111,NULL,true,NULL),
('frame_aurora','moldura','aurora','lendario',112,15,true,NULL),('frame_galaxy','moldura','galaxy','lendario',113,20,true,NULL),
('frame_liquid_gold','moldura','liquid_gold','lendario',114,25,true,NULL),
('title_focus_master','titulo','focus_master','raro',100,NULL,false,NULL),('title_early_bird','titulo','early_bird','comum',101,NULL,false,NULL),
('title_forged','titulo','forged','raro',102,NULL,false,NULL),('title_no_excuses','titulo','no_excuses','comum',103,NULL,false,NULL),
('title_streak_hunter','titulo','streak_hunter','raro',104,NULL,false,NULL),('title_habit_guardian','titulo','habit_guardian','raro',105,NULL,false,NULL),
('title_local_legend','titulo','local_legend','epico',106,NULL,false,NULL),('title_routine_knight','titulo','routine_knight','comum',107,NULL,false,NULL),
('title_discipline_monk','titulo','discipline_monk','epico',108,NULL,false,NULL),('title_unshakable','titulo','unshakable','raro',109,NULL,false,NULL),
('title_check_king','titulo','check_king','comum',110,NULL,false,NULL),('title_strategist','titulo','strategist','comum',111,NULL,false,NULL),
('title_resilient','titulo','resilient','comum',112,NULL,false,NULL),('title_iron_heart','titulo','iron_heart','epico',113,NULL,false,NULL),
('title_autopilot','titulo','autopilot','comum',114,NULL,false,NULL),('title_willpower','titulo','willpower','raro',115,NULL,false,NULL),
('title_day_architect','titulo','day_architect','epico',116,NULL,false,NULL),('title_chaos_tamer','titulo','chaos_tamer','epico',117,NULL,false,NULL),
('title_always_up','titulo','always_up','comum',118,NULL,false,NULL),('title_marathoner','titulo','marathoner','raro',119,NULL,false,NULL),
('title_time_alchemist','titulo','time_alchemist','lendario',120,15,false,NULL),('title_you_vs_you','titulo','you_vs_you','lendario',121,20,false,NULL)
) AS v(id,cat,prev,r,ord,lvl,anim,col)
ON CONFLICT (id) DO NOTHING;

UPDATE public.shop_items SET raridade='raro' WHERE id IN ('frame_gold','frame_neon','title_unstoppable','avatar_dragon');
UPDATE public.shop_items SET raridade='epico' WHERE id IN ('frame_fire','title_phoenix','avatar_unicorn','avatar_crown');
UPDATE public.shop_items SET raridade='lendario' WHERE id = 'title_real_legend';
UPDATE public.shop_items SET animada=true WHERE id IN ('frame_fire','frame_neon');
UPDATE public.shop_items SET config = jsonb_build_object('collection','fantasy') WHERE id IN ('avatar_unicorn','avatar_dragon','avatar_crown');
UPDATE public.shop_items SET config = jsonb_build_object('collection','space') WHERE id = 'avatar_alien';

CREATE OR REPLACE FUNCTION public.purchase_cosmetic(_slug text) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid(); it public.shop_items; lvl integer;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  SELECT * INTO it FROM public.shop_items WHERE id = _slug AND ativo;
  IF NOT FOUND THEN RAISE EXCEPTION 'item not found'; END IF;
  SELECT nivel INTO lvl FROM public.profiles WHERE id = uid FOR UPDATE;
  IF it.nivel_minimo IS NOT NULL AND lvl < it.nivel_minimo THEN RAISE EXCEPTION 'level required'; END IF;
  IF EXISTS (SELECT 1 FROM public.user_items WHERE user_id = uid AND item_id = _slug) THEN RAISE EXCEPTION 'already owned'; END IF;
  RETURN public.buy_item(_slug);
END $$;

CREATE OR REPLACE FUNCTION public.equip_cosmetic(_slug text) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN RETURN public.equip_item(_slug, true); END $$;

CREATE OR REPLACE FUNCTION public.unequip_cosmetic(_tipo text) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid(); eq jsonb;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  IF _tipo NOT IN ('moldura','tema','efeito','som','titulo') THEN RAISE EXCEPTION 'invalid slot'; END IF;
  UPDATE public.profiles SET equipados = equipados - _tipo WHERE id = uid RETURNING equipados INTO eq;
  RETURN eq;
END $$;

REVOKE ALL ON FUNCTION public.purchase_cosmetic(text), public.equip_cosmetic(text), public.unequip_cosmetic(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.purchase_cosmetic(text), public.equip_cosmetic(text), public.unequip_cosmetic(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.mini_card(_uid uuid) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object('id', id, 'username', username, 'avatar', avatar,
    'moldura', equipados->>'moldura', 'titulo', equipados->>'titulo') FROM profiles WHERE id = _uid $$;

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
    'moldura', p.equipados->>'moldura', 'titulo', p.equipados->>'titulo',
    'streak', p.streak_atual, 'recorde', p.streak_recorde,
    'xp_semana', (SELECT coalesce(sum(delta), 0) FROM xp_activity WHERE user_id = _uid AND day BETWEEN w AND w + 6),
    'dias_semana', (SELECT count(*) FROM daily_summaries WHERE user_id = _uid AND cumprido AND data BETWEEN w AND w + 6),
    'hoje_feitas', least(done, due), 'hoje_total', due,
    'cumprido_hoje', coalesce((SELECT cumprido FROM daily_summaries WHERE user_id = _uid AND data = d), false),
    'livre_hoje', due = 0, 'privado', false);
END $$;

CREATE OR REPLACE FUNCTION public.leaderboard(_metric text DEFAULT 'xp'::text, _offset integer DEFAULT 0) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid(); w date := lisbon_week(greatest(least(coalesce(_offset, 0), 1), 0)); res jsonb;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  WITH ppl AS (
    SELECT p.id, p.username, p.avatar, p.nivel, p.streak_atual, p.equipados->>'moldura' AS moldura, p.equipados->>'titulo' AS titulo FROM profiles p
    WHERE p.mostrar_nos_rankings AND p.username IS NOT NULL AND (p.id = uid OR friends_between(uid, p.id))
  ), s AS (
    SELECT ppl.*, (SELECT coalesce(sum(delta), 0) FROM xp_activity x WHERE x.user_id = ppl.id AND x.day BETWEEN w AND w + 6)::int AS xp,
      (SELECT count(*) FROM daily_summaries d WHERE d.user_id = ppl.id AND d.cumprido AND d.data BETWEEN w AND w + 6)::int AS dias
    FROM ppl
  ), r AS (
    SELECT s.*, rank() OVER (ORDER BY CASE _metric WHEN 'dias' THEN s.dias WHEN 'streak' THEN s.streak_atual ELSE s.xp END DESC) AS pos FROM s
  )
  SELECT coalesce(jsonb_agg(jsonb_build_object('id', id, 'username', username, 'avatar', avatar, 'moldura', moldura, 'titulo', titulo,
    'nivel', nivel, 'streak', streak_atual, 'xp', xp, 'dias', dias, 'pos', pos, 'me', id = uid) ORDER BY pos, lower(username)), '[]'::jsonb) INTO res FROM r;
  RETURN jsonb_build_object('week', w, 'rows', res,
    'me_hidden', NOT (SELECT mostrar_nos_rankings FROM profiles WHERE id = uid),
    'reward', (SELECT jsonb_build_object('lugar', lugar, 'moedas', moedas) FROM weekly_rewards WHERE user_id = uid AND semana_inicio = w));
END $$;