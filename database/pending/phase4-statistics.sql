CREATE FUNCTION public.phase4_stats(_from date,_to date) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE uid uuid:=auth.uid(); p public.profiles; f date; e date; days jsonb; cats jsonb; total integer; planned integer; earned integer; coins integer; active integer; goals_done integer;
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
 SELECT * INTO p FROM profiles WHERE id=uid;
 f:=greatest(_from,(p.criado_em AT TIME ZONE p.fuso_horario)::date); e:=least(_to,local_today(p.fuso_horario));
 IF e-f>3660 THEN RAISE EXCEPTION 'range too large'; END IF;
 WITH d AS (SELECT generate_series(f,e,interval '1 day')::date AS activity_day), a AS (
 SELECT d.activity_day,
 (SELECT count(*)::int FROM task_completions c WHERE c.user_id=uid AND c.data=d.activity_day) AS done,
 greatest((SELECT count(*)::int FROM activity_schedule s WHERE s.user_id=uid AND s.day=d.activity_day AND s.period='diaria'),tasks_due_count(uid,d.activity_day,p.fuso_horario))+
 greatest((SELECT count(*)::int FROM activity_schedule s WHERE s.user_id=uid AND s.day=d.activity_day AND s.period='mensal'),(SELECT count(*)::int FROM tasks t WHERE t.user_id=uid AND t.ativa AND t.modo_recorrencia='dia_do_mes' AND (t.criado_em AT TIME ZONE p.fuso_horario)::date<=d.activity_day AND is_month_day(d.activity_day,t.dias_do_mes)),(SELECT count(*)::int FROM task_completions c JOIN tasks t ON t.id=c.task_id WHERE c.user_id=uid AND c.data=d.activity_day AND t.tipo_periodo<>'diaria')) AS due,
 (SELECT coalesce(sum(delta),0)::int FROM xp_activity x WHERE x.user_id=uid AND x.day=d.activity_day) AS xp,
 EXISTS(SELECT 1 FROM activity_visits v WHERE v.user_id=uid AND v.day=d.activity_day) AS observed,
 coalesce((SELECT cumprido FROM daily_summaries s WHERE s.user_id=uid AND s.data=d.activity_day),false) AS met
 FROM d)
 SELECT coalesce(jsonb_agg(jsonb_build_object('day',activity_day,'done',done,'due',greatest(due,done),'xp',xp,'observed',observed,'met',met) ORDER BY activity_day),'[]'::jsonb),coalesce(sum(done),0),coalesce(sum(xp),0),count(*) FILTER(WHERE done>0) INTO days,total,earned,active FROM a;
 SELECT coalesce(sum(n),0)::int INTO planned FROM (
 SELECT count(*)::numeric AS n FROM tasks t CROSS JOIN generate_series(f,e,interval '1 day') dd WHERE t.user_id=uid AND t.ativa AND t.tipo_periodo='diaria' AND (t.criado_em AT TIME ZONE p.fuso_horario)::date<=dd::date AND extract(dow from dd)::smallint=ANY(t.dias_da_semana)
 UNION ALL
 SELECT count(*)::numeric FROM tasks t CROSS JOIN generate_series(f,e,interval '1 day') dd WHERE t.user_id=uid AND t.ativa AND t.tipo_periodo='mensal' AND t.modo_recorrencia='dia_do_mes' AND (t.criado_em AT TIME ZONE p.fuso_horario)::date<=dd::date AND is_month_day(dd::date,t.dias_do_mes)
 UNION ALL
 SELECT coalesce(sum(least(t.meta_vezes,periods.eligible)),0)::numeric FROM tasks t CROSS JOIN LATERAL (SELECT count(*)::int AS eligible FROM generate_series(f,e,interval '1 day') dd WHERE (t.criado_em AT TIME ZONE p.fuso_horario)::date<=dd::date AND extract(dow from dd)::smallint=ANY(t.dias_da_semana) GROUP BY CASE t.tipo_periodo WHEN 'semanal' THEN week_start(dd::date) ELSE date_trunc('month',dd)::date END) periods WHERE t.user_id=uid AND t.ativa AND t.tipo_periodo IN ('semanal','mensal') AND t.modo_recorrencia='x_por_periodo'
 ) q;
 planned:=greatest(planned,total);
 SELECT coalesce(jsonb_agg(row_to_json(q)),'[]'::jsonb) INTO cats FROM (SELECT coalesce(s.category_name,c.nome,'') AS name,count(*)::int AS done FROM task_completions x LEFT JOIN tasks t ON t.id=x.task_id LEFT JOIN categories c ON c.id=t.category_id LEFT JOIN activity_schedule s ON s.user_id=x.user_id AND s.day=x.data AND s.task_id=x.task_id WHERE x.user_id=uid AND x.data BETWEEN f AND e GROUP BY coalesce(s.category_name,c.nome,'') ORDER BY count(*) DESC) q;
 SELECT coalesce(sum(quantidade),0)::int INTO coins FROM coin_transactions WHERE user_id=uid AND quantidade>0 AND (criado_em AT TIME ZONE p.fuso_horario)::date BETWEEN f AND e;
 SELECT count(*) INTO goals_done FROM goals WHERE user_id=uid AND concluido_em IS NOT NULL AND (concluido_em AT TIME ZONE p.fuso_horario)::date BETWEEN f AND e;
 RETURN jsonb_build_object('from',f,'to',e,'days',days,'categories',cats,'done',total,'due',planned,'rate',CASE WHEN planned=0 THEN 0 ELSE least(100,round(total::numeric/planned*100,1)) END,'xp',earned,'coins',coins,'active_days',active,'goals',goals_done,'streak',p.streak_atual,'record',p.streak_recorde,'has_history',f<=e,'schedule_estimated',true,'active_goals',coalesce((SELECT jsonb_agg(jsonb_build_object('id',id,'title',titulo,'value',valor_atual,'target',valor_alvo,'mode',modo_progresso,'milestones_done',(SELECT count(*) FROM goal_milestones m WHERE m.goal_id=g.id AND m.concluido),'milestones_total',(SELECT count(*) FROM goal_milestones m WHERE m.goal_id=g.id))) FROM goals g WHERE g.user_id=uid AND g.estado='ativo'),'[]'::jsonb));
END $$;
REVOKE ALL ON FUNCTION public.phase4_stats(date,date) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.phase4_stats(date,date) TO authenticated;
