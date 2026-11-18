REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon, authenticated;

GRANT SELECT ON public.profiles TO authenticated;
GRANT UPDATE (nome, avatar, idioma, minimo_streak, fuso_horario, onboarded, ultima_semana_vista, visibilidade_perfil, mostrar_nos_rankings) ON public.profiles TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.categories TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tasks TO authenticated;
GRANT SELECT ON public.task_completions TO authenticated;
GRANT SELECT ON public.daily_summaries TO authenticated;

GRANT SELECT ON public.goals TO authenticated;
GRANT INSERT (titulo, descricao, category_id, prazo, tamanho, modo_progresso, valor_alvo, unidade) ON public.goals TO authenticated;
GRANT UPDATE (titulo, descricao, category_id, prazo, tamanho, modo_progresso, valor_alvo, unidade) ON public.goals TO authenticated;
GRANT SELECT, DELETE ON public.goal_milestones TO authenticated;
GRANT INSERT (goal_id, titulo, ordem) ON public.goal_milestones TO authenticated;
GRANT UPDATE (titulo, ordem) ON public.goal_milestones TO authenticated;

GRANT SELECT ON public.coin_transactions TO authenticated;
GRANT SELECT ON public.shop_items TO authenticated;
GRANT SELECT ON public.user_items TO authenticated;
GRANT SELECT, DELETE ON public.life_rewards TO authenticated;
GRANT INSERT (titulo, descricao, nivel_necessario) ON public.life_rewards TO authenticated;
GRANT UPDATE (titulo, descricao, nivel_necessario) ON public.life_rewards TO authenticated;
GRANT SELECT ON public.streak_freezes TO authenticated;
GRANT SELECT ON public.comeback_cycles TO authenticated;
GRANT SELECT ON public.comeback_missions TO authenticated;
GRANT UPDATE (titulo) ON public.comeback_missions TO authenticated;
GRANT SELECT ON public.daily_chests TO authenticated;

GRANT SELECT ON public.achievement_catalog TO authenticated;
GRANT SELECT ON public.user_achievements TO authenticated;
GRANT SELECT ON public.boss_catalog TO authenticated;
GRANT SELECT ON public.weekly_boss_runs TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.weekly_reviews TO authenticated;
GRANT SELECT ON public.xp_activity TO authenticated;
GRANT SELECT ON public.activity_schedule TO authenticated;
GRANT SELECT ON public.activity_visits TO authenticated;

GRANT SELECT, INSERT, DELETE ON public.push_subscriptions TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.notification_settings TO authenticated;
GRANT SELECT ON public.notification_log TO authenticated;

GRANT SELECT ON public.friendships TO authenticated;
GRANT SELECT ON public.partnerships TO authenticated;
GRANT SELECT ON public.nudges TO authenticated;
GRANT SELECT ON public.duo_results TO authenticated;
GRANT SELECT ON public.weekly_rewards TO authenticated;
GRANT SELECT (id, user_id, tipo, dados, criado_em) ON public.feed_events TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.feed_reactions TO authenticated;

GRANT SELECT ON public.ai_usage TO authenticated;
GRANT SELECT, DELETE ON public.ai_conversations TO authenticated;
GRANT SELECT, DELETE ON public.ai_messages TO authenticated;
GRANT SELECT, DELETE ON public.ai_weekly_reviews TO authenticated;
