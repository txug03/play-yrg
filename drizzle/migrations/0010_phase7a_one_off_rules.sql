ALTER TABLE public.tasks ADD CONSTRAINT tasks_unica_needs_date CHECK (tipo_periodo <> 'unica' OR data_agendada IS NOT NULL);

-- Daily tasks completed on _d plus one-off tasks scheduled for _d that were completed on or before _d.
CREATE OR REPLACE FUNCTION public.tasks_done_count(_uid uuid, _d date)
 RETURNS integer LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  select ((select count(*) from public.task_completions c join public.tasks t on t.id = c.task_id
            where c.user_id = _uid and c.data = _d and t.ativa and t.tipo_periodo = 'diaria')
        + (select count(*) from public.tasks t
            where t.user_id = _uid and t.ativa and t.tipo_periodo = 'unica' and t.data_agendada = _d
              and exists (select 1 from public.task_completions c where c.task_id = t.id and c.data <= _d)))::int
$function$;
REVOKE ALL ON FUNCTION public.tasks_done_count(uuid, date) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.tasks_done_count(uuid, date) TO service_role;

CREATE OR REPLACE FUNCTION public.tasks_due_count(_uid uuid, _d date, _tz text)
 RETURNS integer LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  select count(*)::int from public.tasks t
  where t.user_id = _uid and t.ativa and (t.criado_em at time zone _tz)::date <= _d
    and ((t.tipo_periodo = 'diaria' and extract(dow from _d)::smallint = any(t.dias_da_semana))
      or (t.tipo_periodo = 'unica' and t.data_agendada = _d))
$function$;

-- A day that reached the minimum thanks to a one-off mission finished before its date (no toggle happened that day).
CREATE OR REPLACE FUNCTION public.one_off_day_met(_uid uuid, _d date, _tz text, _min integer)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  select exists (select 1 from public.tasks t join public.task_completions c on c.task_id = t.id
                 where t.user_id = _uid and t.ativa and t.tipo_periodo = 'unica' and t.data_agendada = _d and c.data < _d)
     and public.tasks_due_count(_uid, _d, _tz) > 0
     and public.tasks_done_count(_uid, _d)::numeric / public.tasks_due_count(_uid, _d, _tz) * 100 >= _min
$function$;
REVOKE ALL ON FUNCTION public.one_off_day_met(uuid, date, text, integer) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.one_off_day_met(uuid, date, text, integer) TO service_role;

CREATE OR REPLACE FUNCTION public.tasks_set_xp()
 RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public'
AS $function$
begin
  new.xp := public.xp_for(new.dificuldade);
  new.user_id := auth.uid();
  if TG_OP = 'UPDATE' then
    if (old.tipo_periodo = 'unica' or new.tipo_periodo = 'unica')
       and (new.tipo_periodo is distinct from old.tipo_periodo or new.data_agendada is distinct from old.data_agendada)
       and exists (select 1 from public.task_completions c where c.task_id = old.id) then
      raise exception 'one-off locked';
    end if;
  end if;
  if new.tipo_periodo = 'unica' then
    if new.data_agendada is null then raise exception 'one-off needs date'; end if;
    new.modo_recorrencia := 'dias_fixos'; new.meta_vezes := 1; new.dias_do_mes := '{}'; new.dias_da_semana := '{0,1,2,3,4,5,6}';
  else
    new.data_agendada := null; new.hora_agendada := null;
    if new.tipo_periodo = 'diaria' then
      new.modo_recorrencia := 'dias_fixos'; new.meta_vezes := 1; new.dias_do_mes := '{}';
    elsif new.tipo_periodo = 'semanal' then
      new.modo_recorrencia := 'x_por_periodo'; new.meta_vezes := least(greatest(new.meta_vezes, 1), 7); new.dias_do_mes := '{}';
    else
      if new.modo_recorrencia = 'dia_do_mes' then
        if coalesce(array_length(new.dias_do_mes, 1), 0) = 0
           or exists (select 1 from unnest(new.dias_do_mes) x where x < 0 or x > 31) then
          raise exception 'invalid dias_do_mes';
        end if;
        new.meta_vezes := array_length(new.dias_do_mes, 1);
      else
        new.modo_recorrencia := 'x_por_periodo'; new.meta_vezes := least(greatest(new.meta_vezes, 1), 31); new.dias_do_mes := '{}';
      end if;
      new.dias_da_semana := '{0,1,2,3,4,5,6}';
    end if;
  end if;
  if coalesce(array_length(new.dias_da_semana, 1), 0) = 0 then new.dias_da_semana := '{0,1,2,3,4,5,6}'; end if;
  if new.goal_id is not null and not exists (select 1 from public.goals g where g.id = new.goal_id and g.user_id = auth.uid()) then
    raise exception 'invalid goal';
  end if;
  return new;
end $function$;

CREATE OR REPLACE FUNCTION public.toggle_task(_task_id uuid)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare
  uid uuid := auth.uid(); p public.profiles; t public.tasks; today date; existing public.task_completions;
  mult numeric; xp_delta integer := 0; pbonus integer := 0; due integer := 0; done integer := 0; s public.daily_summaries;
  bonus_delta integer := 0; old_level integer; new_level integer; completed boolean; met boolean;
  pstart date; cnt integer := 0; coin_delta integer := 0; bcoin_delta integer := 0; late boolean := false;
begin
  if uid is null then raise exception 'not authenticated'; end if;
  perform public.sync_streak();
  select * into p from public.profiles where id = uid for update;
  select * into t from public.tasks where id = _task_id and user_id = uid;
  if not found then raise exception 'task not found'; end if;
  if not t.ativa then raise exception 'task paused'; end if;
  today := public.local_today(p.fuso_horario);
  old_level := p.nivel;
  mult := case when p.streak_atual >= 100 then 2 when p.streak_atual >= 30 then 1.5 when p.streak_atual >= 7 then 1.2 else 1 end;
  pstart := case t.tipo_periodo when 'semanal' then public.week_start(today)
                                when 'mensal' then date_trunc('month', today)::date else today end;

  if t.tipo_periodo = 'unica' then
    -- One-off: a single completion ever, whatever day it was recorded on.
    select * into existing from public.task_completions where task_id = _task_id order by data desc limit 1;
  else
    select * into existing from public.task_completions where task_id = _task_id and data = today;
  end if;
  if existing.id is not null then
    delete from public.task_completions where id = existing.id;
    xp_delta := -existing.xp_ganho; pbonus := -existing.bonus_xp; coin_delta := -existing.moedas_ganhas; completed := false;
  else
    coin_delta := public.coins_for(t.dificuldade);
    if t.tipo_periodo = 'unica' then
      late := t.data_agendada < today;
      xp_delta := round(t.xp * mult * (case when late then 0.5 else 1 end))::int;
      if late then coin_delta := round(coin_delta * 0.5)::int; end if;
    elsif t.tipo_periodo = 'mensal' and t.modo_recorrencia = 'dia_do_mes' then
      if public.is_month_day(today, t.dias_do_mes) then null;
      elsif public.is_month_day(today - 1, t.dias_do_mes)
            and not exists (select 1 from public.task_completions where task_id = _task_id and data = today - 1) then null;
      else raise exception 'task not due today'; end if;
      xp_delta := round(t.xp * 3 * mult)::int;
    else
      if not (extract(dow from today)::smallint = any(t.dias_da_semana)) then raise exception 'task not due today'; end if;
      xp_delta := round(t.xp * mult)::int;
      if t.tipo_periodo in ('semanal', 'mensal') then
        select count(*) into cnt from public.task_completions where task_id = _task_id and data between pstart and today;
        if cnt >= t.meta_vezes then raise exception 'period goal reached'; end if;
        if cnt + 1 = t.meta_vezes then
          pbonus := round(t.xp * (case when t.tipo_periodo = 'semanal' then 2 else 4 end) * mult)::int;
        end if;
      end if;
    end if;
    insert into public.task_completions (task_id, user_id, data, xp_ganho, bonus_xp, moedas_ganhas)
      values (_task_id, uid, today, xp_delta, pbonus, coin_delta);
    completed := true;
  end if;

  if t.tipo_periodo = 'diaria' or (t.tipo_periodo = 'unica' and t.data_agendada = today) then
    insert into public.daily_summaries (user_id, data) values (uid, today) on conflict do nothing;
    select * into s from public.daily_summaries where user_id = uid and data = today;
    due := public.tasks_due_count(uid, today, p.fuso_horario);
    done := public.tasks_done_count(uid, today);
    if due > 0 and done >= due and s.bonus = 0 then bonus_delta := 50; bcoin_delta := 10;
    elsif done < due and s.bonus > 0 then bonus_delta := -s.bonus; bcoin_delta := -s.moedas_bonus; end if;
    met := due > 0 and (done::numeric / due) * 100 >= p.minimo_streak;
    if met and not s.cumprido then
      p.streak_atual := p.streak_atual + 1;
      p.streak_recorde := greatest(p.streak_recorde, p.streak_atual);
      p.ultimo_dia_completo := today;
    elsif not met and s.cumprido then
      p.streak_atual := greatest(p.streak_atual - 1, 0);
      p.ultimo_dia_completo := (select max(data) from public.daily_summaries where user_id = uid and cumprido and data < today);
    end if;
    update public.daily_summaries set cumprido = met, bonus = bonus + bonus_delta, moedas_bonus = moedas_bonus + bcoin_delta
      where user_id = uid and data = today;
  elsif t.tipo_periodo = 'unica' then
    cnt := case when completed then 1 else 0 end;
  else
    select count(*) into cnt from public.task_completions where task_id = _task_id and data between pstart and today;
  end if;

  -- Coins: refuse to undo if the coins were already spent (prevents check/spend/uncheck farming)
  if p.moedas + coin_delta + bcoin_delta < 0 then raise exception 'coins spent'; end if;
  perform public.add_coins(uid, coin_delta, case when completed then 'tarefa' else 'tarefa_anulada' end, t.titulo, 'task', _task_id::text, null);
  perform public.add_coins(uid, bcoin_delta, 'dia_perfeito', 'perfect_day', 'day', today::text, null);

  p.xp_total := greatest(p.xp_total + xp_delta + pbonus + bonus_delta, 0);
  new_level := public.level_from_xp(p.xp_total);
  update public.profiles set xp_total = p.xp_total, nivel = new_level, streak_atual = p.streak_atual,
    streak_recorde = p.streak_recorde, ultimo_dia_completo = p.ultimo_dia_completo where id = uid;

  return jsonb_build_object('completed', completed, 'xp_gained', xp_delta, 'bonus', bonus_delta,
    'period_bonus', pbonus, 'period_count', cnt, 'meta', t.meta_vezes,
    'leveled_up', new_level > old_level, 'nivel', new_level, 'xp_total', p.xp_total,
    'streak', p.streak_atual, 'done', done, 'due', due,
    'coins', coin_delta, 'bonus_coins', bcoin_delta, 'cumprido', coalesce(met, false), 'late', late);
end $function$;

CREATE OR REPLACE FUNCTION public.sync_streak()
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare
  p public.profiles; uid uuid := auth.uid(); today date; d date; broken boolean := false; lost integer := 0;
  nmiss integer := 0; lastmiss date; mstart date; ran boolean := false;
begin
  if uid is null then raise exception 'not authenticated'; end if;
  select * into p from public.profiles where id = uid for update;
  today := public.local_today(p.fuso_horario);
  mstart := date_trunc('month', today)::date;
  if p.congelamentos_mes is null then
    p.congelamentos_mes := mstart;
  elsif p.congelamentos_mes < mstart then
    p.congelamentos := least(p.congelamentos + 1, 2);
    p.congelamentos_mes := mstart;
  end if;
  d := coalesce(p.ultimo_dia_avaliado + 1, (p.criado_em at time zone p.fuso_horario)::date);
  while d < today loop
    ran := true;
    if not exists (select 1 from public.daily_summaries s where s.user_id = uid and s.data = d and s.cumprido)
       and not exists (select 1 from public.streak_freezes f where f.user_id = uid and f.data = d)
       and public.tasks_due_count(uid, d, p.fuso_horario) > 0 then
      if public.one_off_day_met(uid, d, p.fuso_horario, p.minimo_streak) then
        -- Met by a one-off mission finished before its date: nothing was toggled that day, so record it now.
        insert into public.daily_summaries (user_id, data) values (uid, d) on conflict do nothing;
        update public.daily_summaries set cumprido = true where user_id = uid and data = d;
        p.streak_atual := p.streak_atual + 1;
        p.streak_recorde := greatest(p.streak_recorde, p.streak_atual);
        p.ultimo_dia_completo := d;
      else
        nmiss := nmiss + 1; lastmiss := d;
        if p.streak_atual > 0 then broken := true; lost := p.streak_atual; end if;
        p.streak_atual := 0;
      end if;
    end if;
    d := d + 1;
  end loop;
  if ran then
    if broken and nmiss = 1 and lastmiss = today - 1 then
      p.freeze_dia := lastmiss; p.freeze_streak := lost;
    elsif nmiss > 0 then
      p.freeze_dia := null; p.freeze_streak := 0;
    end if;
  end if;
  if p.freeze_dia is not null and p.freeze_dia <> today - 1 then p.freeze_dia := null; p.freeze_streak := 0; end if;
  if not exists (select 1 from public.daily_summaries s where s.user_id = uid and s.data = today and s.cumprido)
     and public.one_off_day_met(uid, today, p.fuso_horario, p.minimo_streak) then
    insert into public.daily_summaries (user_id, data) values (uid, today) on conflict do nothing;
    update public.daily_summaries set cumprido = true where user_id = uid and data = today;
    p.streak_atual := p.streak_atual + 1;
    p.streak_recorde := greatest(p.streak_recorde, p.streak_atual);
    p.ultimo_dia_completo := today;
  end if;
  update public.profiles set streak_atual = p.streak_atual, streak_recorde = p.streak_recorde,
    ultimo_dia_completo = p.ultimo_dia_completo, ultimo_dia_avaliado = today - 1,
    congelamentos = p.congelamentos, congelamentos_mes = p.congelamentos_mes,
    freeze_dia = p.freeze_dia, freeze_streak = p.freeze_streak where id = uid;
  return jsonb_build_object('broken', broken, 'lost', lost, 'today', today,
    'can_freeze', p.freeze_dia is not null, 'freezes', p.congelamentos);
end $function$;

CREATE OR REPLACE FUNCTION public.period_days(_from date, _to date)
 RETURNS TABLE(dia date, due integer, done integer, cumprido boolean, xp integer)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
WITH p AS (SELECT fuso_horario AS tz FROM profiles WHERE id=auth.uid()),
d AS (SELECT generate_series(_from,least(_to,_from+62),interval '1 day')::date AS dia)
SELECT d.dia, tasks_due_count(auth.uid(),d.dia,p.tz),
(SELECT count(*)::int FROM task_completions c JOIN tasks t ON t.id=c.task_id WHERE c.user_id=auth.uid() AND c.data=d.dia AND t.tipo_periodo='diaria')
 + (SELECT count(*)::int FROM tasks t WHERE t.user_id=auth.uid() AND t.tipo_periodo='unica' AND t.data_agendada=d.dia
      AND EXISTS (SELECT 1 FROM task_completions c WHERE c.task_id=t.id AND c.data<=d.dia)),
coalesce((SELECT s.cumprido FROM daily_summaries s WHERE s.user_id=auth.uid() AND s.data=d.dia),false),
(SELECT coalesce(sum(x.delta),0)::int FROM xp_activity x WHERE x.user_id=auth.uid() AND x.day=d.dia)
FROM d CROSS JOIN p ORDER BY d.dia
$function$;

CREATE OR REPLACE FUNCTION public.notifications_due(_now timestamp with time zone DEFAULT now())
 RETURNS TABLE(user_id uuid, idioma text, tipo text, referencia text, dia date, payload jsonb)
 LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE r record; lt timestamp; ld date; tm time; due integer; done integer; need integer; hard record;
BEGIN
  FOR r IN SELECT s.*, p.fuso_horario, p.idioma AS lang, p.streak_atual, p.minimo_streak, p.congelamentos
           FROM notification_settings s JOIN profiles p ON p.id = s.user_id
           WHERE s.ativo AND EXISTS (SELECT 1 FROM push_subscriptions ps WHERE ps.user_id = s.user_id) LOOP
    lt := _now AT TIME ZONE coalesce(r.fuso_horario, 'Europe/Lisbon');
    ld := lt::date; tm := lt::time;
    CONTINUE WHEN in_quiet_hours(tm, r.silencio_inicio, r.silencio_fim);

    IF r.lembrete_tarefas THEN
      RETURN QUERY
      SELECT r.user_id, r.lang, 'tarefa'::text, t.id::text, ld, jsonb_build_object('titulo', t.titulo)
      FROM tasks t
      WHERE t.user_id = r.user_id AND t.ativa AND t.hora_lembrete IS NOT NULL
        AND t.hora_lembrete <= tm AND t.hora_lembrete > tm - interval '15 minutes'
        AND NOT EXISTS (SELECT 1 FROM task_completions c WHERE c.task_id = t.id AND c.data = ld)
        AND NOT EXISTS (SELECT 1 FROM notification_log l WHERE l.user_id = r.user_id AND l.tipo = 'tarefa' AND l.referencia = t.id::text AND l.data = ld)
        AND CASE
          WHEN t.tipo_periodo = 'unica' THEN t.data_agendada = ld
            AND NOT EXISTS (SELECT 1 FROM task_completions c WHERE c.task_id = t.id)
          WHEN t.modo_recorrencia = 'dia_do_mes' THEN is_month_day(ld, t.dias_do_mes)
          WHEN t.tipo_periodo = 'diaria' THEN extract(dow FROM ld)::smallint = ANY(t.dias_da_semana)
          ELSE extract(dow FROM ld)::smallint = ANY(t.dias_da_semana)
            AND (SELECT count(*) FROM task_completions c WHERE c.task_id = t.id
                 AND c.data BETWEEN (CASE WHEN t.tipo_periodo = 'semanal' THEN week_start(ld) ELSE date_trunc('month', ld)::date END) AND ld) < t.meta_vezes
        END;
    END IF;

    IF (r.alerta_noite AND tm >= r.hora_alerta_noite AND tm < r.hora_alerta_noite + interval '30 minutes')
       OR (r.resumo_manha AND tm >= r.hora_resumo_manha AND tm < r.hora_resumo_manha + interval '30 minutes') THEN
      due := tasks_due_count(r.user_id, ld, r.fuso_horario);
      done := tasks_done_count(r.user_id, ld);
      IF due > 0 THEN
        IF r.alerta_noite AND tm >= r.hora_alerta_noite AND tm < r.hora_alerta_noite + interval '30 minutes'
           AND NOT coalesce((SELECT cumprido FROM daily_summaries d WHERE d.user_id = r.user_id AND d.data = ld), false)
           AND NOT EXISTS (SELECT 1 FROM notification_log l WHERE l.user_id = r.user_id AND l.tipo = 'noite' AND l.data = ld) THEN
          need := greatest(ceil(due * r.minimo_streak / 100.0)::int - done, 1);
          RETURN QUERY SELECT r.user_id, r.lang, 'noite'::text, ''::text, ld,
            jsonb_build_object('faltam', need, 'streak', r.streak_atual, 'congelamentos', r.congelamentos, 'badge', greatest(due - done, 0));
        END IF;
        IF r.resumo_manha AND tm >= r.hora_resumo_manha AND tm < r.hora_resumo_manha + interval '30 minutes'
           AND NOT EXISTS (SELECT 1 FROM notification_log l WHERE l.user_id = r.user_id AND l.tipo = 'manha' AND l.data = ld) THEN
          SELECT t.titulo INTO hard FROM tasks t
            WHERE t.user_id = r.user_id AND t.ativa
              AND ((t.tipo_periodo = 'diaria' AND extract(dow FROM ld)::smallint = ANY(t.dias_da_semana))
                OR (t.tipo_periodo = 'unica' AND t.data_agendada = ld))
              AND NOT EXISTS (SELECT 1 FROM task_completions c WHERE c.task_id = t.id AND (c.data = ld OR t.tipo_periodo = 'unica'))
            ORDER BY t.dificuldade DESC, t.criado_em LIMIT 1;
          RETURN QUERY SELECT r.user_id, r.lang, 'manha'::text, ''::text, ld,
            jsonb_build_object('total', due, 'principal', hard.titulo, 'badge', greatest(due - done, 0));
        END IF;
      END IF;
    END IF;
  END LOOP;
END $function$;

CREATE OR REPLACE FUNCTION public.social_card(_uid uuid)
 RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE p profiles; w date := lisbon_week(); d date; due integer; done integer;
BEGIN
  SELECT * INTO p FROM profiles WHERE id = _uid;
  IF NOT FOUND THEN RETURN NULL; END IF;
  d := local_today(p.fuso_horario);
  due := tasks_due_count(_uid, d, p.fuso_horario);
  done := tasks_done_count(_uid, d);
  RETURN jsonb_build_object('id', p.id, 'username', p.username, 'avatar', p.avatar, 'nivel', p.nivel,
    'moldura', p.equipados->>'moldura', 'titulo', p.equipados->>'titulo',
    'streak', p.streak_atual, 'recorde', p.streak_recorde,
    'xp_semana', (SELECT coalesce(sum(delta), 0) FROM xp_activity WHERE user_id = _uid AND day BETWEEN w AND w + 6),
    'dias_semana', (SELECT count(*) FROM daily_summaries WHERE user_id = _uid AND cumprido AND data BETWEEN w AND w + 6),
    'hoje_feitas', least(done, due), 'hoje_total', due,
    'cumprido_hoje', coalesce((SELECT cumprido FROM daily_summaries WHERE user_id = _uid AND data = d), false),
    'livre_hoje', due = 0, 'privado', false);
END $function$;