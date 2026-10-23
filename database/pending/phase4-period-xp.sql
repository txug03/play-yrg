-- Apply only after phase4_statistics; preserves daily streak counts while including recorded boss/comeback XP.
CREATE OR REPLACE FUNCTION public.period_days(_from date,_to date)
RETURNS TABLE(dia date,due integer,done integer,cumprido boolean,xp integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
WITH p AS (SELECT fuso_horario AS tz FROM profiles WHERE id=auth.uid()),
d AS (SELECT generate_series(_from,least(_to,_from+62),interval '1 day')::date AS dia)
SELECT d.dia, tasks_due_count(auth.uid(),d.dia,p.tz),
(SELECT count(*)::int FROM task_completions c JOIN tasks t ON t.id=c.task_id WHERE c.user_id=auth.uid() AND c.data=d.dia AND t.tipo_periodo='diaria'),
coalesce((SELECT s.cumprido FROM daily_summaries s WHERE s.user_id=auth.uid() AND s.data=d.dia),false),
(SELECT coalesce(sum(x.delta),0)::int FROM xp_activity x WHERE x.user_id=auth.uid() AND x.day=d.dia)
FROM d CROSS JOIN p ORDER BY d.dia
$$;
