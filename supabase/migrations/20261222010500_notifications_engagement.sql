-- Notifications: new engagement types, daily cap with priority, comeback marks and last access.
-- Idempotent: safe to run more than once.

ALTER TABLE public.notification_settings
  ADD COLUMN IF NOT EXISTS streak_congelamentos boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS metas_objetivos boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS regresso boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS resumo_semana boolean NOT NULL DEFAULT true;

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS ultimo_acesso timestamptz;

-- Best known last access for existing accounts: last visit day, last completion or sign-up.
UPDATE public.profiles p SET ultimo_acesso = greatest(
    p.criado_em,
    coalesce((SELECT max(c.criado_em) FROM public.task_completions c WHERE c.user_id = p.id), p.criado_em),
    coalesce((SELECT (max(v.day)::timestamp + interval '12 hours') AT TIME ZONE coalesce(p.fuso_horario, 'Europe/Lisbon')
              FROM public.activity_visits v WHERE v.user_id = p.id), p.criado_em))
  WHERE p.ultimo_acesso IS NULL;

-- Called when the app opens; writes at most once per hour.
CREATE OR REPLACE FUNCTION public.touch_last_access()
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  UPDATE profiles SET ultimo_acesso = now()
  WHERE id = auth.uid() AND (ultimo_acesso IS NULL OR ultimo_acesso < now() - interval '1 hour')
$function$;
REVOKE ALL ON FUNCTION public.touch_last_access() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.touch_last_access() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.notifications_due(_now timestamp with time zone DEFAULT now())
 RETURNS TABLE(user_id uuid, idioma text, tipo text, referencia text, dia date, payload jsonb)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  r record; lt timestamp; ld date; tm time; tz text; due integer; done integer; need integer; hard record; x record; c jsonb;
  -- Engagement types share a cap of 3 a day and are sent in this priority order (rank 1 first).
  engagement constant text[] := ARRAY['congelamento','ultima_hora','noite','manha','meta_semana','objetivo_prazo','mensal_fecho','marco_streak','resumo_semana','regresso'];
  cand jsonb; sent integer; emitted integer; reserved integer; rk integer;
  away integer; yd date; ws date; ms date; me date; synced boolean; yday_ok boolean; met_today boolean;
  eff_streak integer; freezes integer; freeze_ok boolean; fstreak integer; mstreak integer;
  p_freeze boolean; p_last boolean; p_evening boolean; p_morning boolean;
  n integer; titles jsonb; first_item jsonb; overdue integer; noite_at timestamptz;
  wk_done integer; wk_total integer; wk_xp integer; wk_days integer;
BEGIN
  FOR r IN SELECT s.*, p.fuso_horario, p.idioma AS lang, p.streak_atual, p.minimo_streak, p.congelamentos, p.congelamentos_mes,
                  p.ultimo_dia_avaliado, p.ultimo_dia_completo, p.freeze_dia, p.freeze_streak AS fz_streak,
                  coalesce(p.ultimo_acesso, p.criado_em) AS acesso
           FROM notification_settings s JOIN profiles p ON p.id = s.user_id
           WHERE s.ativo AND EXISTS (SELECT 1 FROM push_subscriptions ps WHERE ps.user_id = s.user_id) LOOP
    tz := coalesce(r.fuso_horario, 'Europe/Lisbon');
    lt := _now AT TIME ZONE tz;
    ld := lt::date; tm := lt::time;
    CONTINUE WHEN in_quiet_hours(tm, r.silencio_inicio, r.silencio_fim);

    -- Task reminders: outside the daily cap, unchanged.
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

    cand := '[]'::jsonb;
    p_freeze := false; p_last := false; p_evening := false; p_morning := false;
    away := ld - (r.acesso AT TIME ZONE tz)::date;

    IF away >= 2 THEN
      -- Away for 2+ days: only the comeback invite, once per mark.
      IF r.regresso AND away IN (2, 7, 14, 30) AND tm >= time '18:00' AND tm < time '18:30'
         AND NOT EXISTS (SELECT 1 FROM notification_log l WHERE l.user_id = r.user_id AND l.tipo = 'regresso' AND (l.data = ld OR l.referencia = away::text || ':' || (ld - away)::text)) THEN
        cand := cand || jsonb_build_object('rank', 10, 'tipo', 'regresso', 'ref', away::text || ':' || (ld - away)::text, 'payload', jsonb_build_object('dias', away));
      END IF;
    ELSE
      yd := ld - 1; ws := week_start(ld); ms := date_trunc('month', ld)::date; me := (ms + interval '1 month - 1 day')::date;
      due := tasks_due_count(r.user_id, ld, tz);
      done := tasks_done_count(r.user_id, ld);
      met_today := coalesce((SELECT d.cumprido FROM daily_summaries d WHERE d.user_id = r.user_id AND d.data = ld), false)
                   OR one_off_day_met(r.user_id, ld, tz, r.minimo_streak);
      -- sync_streak evaluates yesterday when the app opens; until then the stored streak may be stale.
      synced := r.ultimo_dia_avaliado IS NOT NULL AND r.ultimo_dia_avaliado >= yd;
      yday_ok := tasks_due_count(r.user_id, yd, tz) = 0
                 OR coalesce((SELECT d.cumprido FROM daily_summaries d WHERE d.user_id = r.user_id AND d.data = yd), false)
                 OR EXISTS (SELECT 1 FROM streak_freezes f WHERE f.user_id = r.user_id AND f.data = yd)
                 OR one_off_day_met(r.user_id, yd, tz, r.minimo_streak);
      eff_streak := CASE WHEN synced OR yday_ok THEN r.streak_atual ELSE 0 END;
      freezes := CASE WHEN r.congelamentos_mes IS NOT NULL AND r.congelamentos_mes < ms THEN least(r.congelamentos + 1, 2) ELSE r.congelamentos END;
      -- Same rule as use_streak_freeze: only yesterday was missed and it broke a running streak.
      IF synced THEN
        freeze_ok := r.freeze_dia = yd AND r.fz_streak >= 3; fstreak := r.fz_streak;
      ELSE
        freeze_ok := NOT yday_ok AND r.streak_atual >= 3 AND r.ultimo_dia_avaliado = yd - 1; fstreak := r.streak_atual;
      END IF;
      freeze_ok := coalesce(freeze_ok, false) AND freezes > 0 AND r.streak_congelamentos
                   AND NOT EXISTS (SELECT 1 FROM streak_freezes f WHERE f.user_id = r.user_id AND f.data = yd);

      -- 1. Freeze still usable (08:00); replaces the morning summary that day.
      IF freeze_ok AND NOT EXISTS (SELECT 1 FROM notification_log l WHERE l.user_id = r.user_id AND l.tipo = 'congelamento' AND l.data = ld) THEN
        IF tm >= time '08:00' AND tm < time '08:30' THEN
          cand := cand || jsonb_build_object('rank', 1, 'tipo', 'congelamento', 'ref', '', 'payload', jsonb_build_object('streak', fstreak, 'congelamentos', freezes));
        ELSIF tm < time '08:00' THEN p_freeze := true;
        END IF;
      END IF;

      -- 2. Last hour (22:00): long streak at risk, evening alert already sent, nothing completed since.
      IF r.streak_congelamentos AND eff_streak >= 7 AND due > 0 AND NOT met_today
         AND NOT EXISTS (SELECT 1 FROM notification_log l WHERE l.user_id = r.user_id AND l.tipo = 'ultima_hora' AND l.data = ld) THEN
        IF tm >= time '22:00' AND tm < time '22:30' THEN
          SELECT l.enviada_em INTO noite_at FROM notification_log l WHERE l.user_id = r.user_id AND l.tipo = 'noite' AND l.data = ld;
          IF noite_at IS NOT NULL AND NOT EXISTS (SELECT 1 FROM task_completions tc WHERE tc.user_id = r.user_id AND tc.criado_em > noite_at) THEN
            need := greatest(ceil(due * r.minimo_streak / 100.0)::int - done, 1);
            cand := cand || jsonb_build_object('rank', 2, 'tipo', 'ultima_hora', 'ref', '', 'payload', jsonb_build_object('faltam', need, 'streak', eff_streak, 'badge', greatest(due - done, 0)));
          END IF;
        ELSIF tm < time '22:00' AND r.alerta_noite AND NOT in_quiet_hours(time '22:00', r.silencio_inicio, r.silencio_fim) THEN p_last := true;
        END IF;
      END IF;

      -- 3. Evening alert.
      IF r.alerta_noite AND due > 0
         AND NOT coalesce((SELECT cumprido FROM daily_summaries d WHERE d.user_id = r.user_id AND d.data = ld), false)
         AND NOT EXISTS (SELECT 1 FROM notification_log l WHERE l.user_id = r.user_id AND l.tipo = 'noite' AND l.data = ld) THEN
        IF tm >= r.hora_alerta_noite AND tm < r.hora_alerta_noite + interval '30 minutes' THEN
          need := greatest(ceil(due * r.minimo_streak / 100.0)::int - done, 1);
          cand := cand || jsonb_build_object('rank', 3, 'tipo', 'noite', 'ref', '', 'payload',
            jsonb_build_object('faltam', need, 'streak', r.streak_atual, 'congelamentos', r.congelamentos, 'badge', greatest(due - done, 0)));
        ELSIF tm < r.hora_alerta_noite AND NOT in_quiet_hours(r.hora_alerta_noite, r.silencio_inicio, r.silencio_fim) THEN p_evening := true;
        END IF;
      END IF;

      -- 4. Morning summary (skipped on a day the freeze notice applies).
      IF r.resumo_manha AND due > 0 AND NOT freeze_ok
         AND NOT EXISTS (SELECT 1 FROM notification_log l WHERE l.user_id = r.user_id AND l.tipo IN ('manha', 'congelamento') AND l.data = ld) THEN
        IF tm >= r.hora_resumo_manha AND tm < r.hora_resumo_manha + interval '30 minutes' THEN
          SELECT t.titulo INTO hard FROM tasks t
            WHERE t.user_id = r.user_id AND t.ativa
              AND ((t.tipo_periodo = 'diaria' AND extract(dow FROM ld)::smallint = ANY(t.dias_da_semana))
                OR (t.tipo_periodo = 'unica' AND t.data_agendada = ld))
              AND NOT EXISTS (SELECT 1 FROM task_completions c WHERE c.task_id = t.id AND (c.data = ld OR t.tipo_periodo = 'unica'))
            ORDER BY t.dificuldade DESC, t.criado_em LIMIT 1;
          SELECT count(*)::int INTO overdue FROM tasks t
            WHERE t.user_id = r.user_id AND t.ativa AND t.tipo_periodo = 'unica' AND t.data_agendada < ld
              AND NOT EXISTS (SELECT 1 FROM task_completions c WHERE c.task_id = t.id);
          cand := cand || jsonb_build_object('rank', 4, 'tipo', 'manha', 'ref', '', 'payload',
            jsonb_build_object('total', due, 'principal', hard.titulo, 'badge', greatest(due - done, 0), 'atrasadas', overdue));
        ELSIF tm < r.hora_resumo_manha AND NOT in_quiet_hours(r.hora_resumo_manha, r.silencio_inicio, r.silencio_fim) THEN p_morning := true;
        END IF;
      END IF;

      IF r.metas_objetivos AND tm >= time '18:00' AND tm < time '18:30' THEN
        -- 5. Weekly goals still reachable (Thursday and Sunday), grouped.
        IF extract(isodow FROM ld) IN (4, 7)
           AND NOT EXISTS (SELECT 1 FROM notification_log l WHERE l.user_id = r.user_id AND l.tipo = 'meta_semana' AND l.data = ld) THEN
          n := 0; titles := '[]'::jsonb; first_item := NULL;
          FOR x IN
            SELECT t.titulo, k.feitas, t.meta_vezes AS meta
            FROM tasks t CROSS JOIN LATERAL (
              SELECT count(*)::int AS feitas, coalesce(bool_or(tc.data = ld), false) AS hoje
              FROM task_completions tc WHERE tc.task_id = t.id AND tc.data BETWEEN ws AND ld) k
            WHERE t.user_id = r.user_id AND t.ativa AND t.tipo_periodo = 'semanal' AND k.feitas < t.meta_vezes
              AND (SELECT count(*) FROM generate_series(ld, ws + 6, interval '1 day') g
                   WHERE extract(dow FROM g)::smallint = ANY(t.dias_da_semana) AND NOT (g::date = ld AND k.hoje)) >= t.meta_vezes - k.feitas
            ORDER BY t.meta_vezes - k.feitas, t.criado_em
          LOOP
            n := n + 1;
            IF n <= 3 THEN titles := titles || to_jsonb(x.titulo); END IF;
            IF first_item IS NULL THEN
              first_item := jsonb_build_object('task', x.titulo, 'done', x.feitas, 'goal', x.meta, 'left', x.meta - x.feitas);
            END IF;
          END LOOP;
          IF n > 0 THEN
            cand := cand || jsonb_build_object('rank', 5, 'tipo', 'meta_semana', 'ref', '', 'payload',
              first_item || jsonb_build_object('count', n, 'tasks', titles, 'days', ws + 6 - ld + 1));
          END IF;
        END IF;

        -- 6. Goal deadline in 7 or 2 days with progress under 70%: only the nearest deadline.
        IF NOT EXISTS (SELECT 1 FROM notification_log l WHERE l.user_id = r.user_id AND l.tipo = 'objetivo_prazo' AND l.data = ld) THEN
          SELECT g.id, g.titulo, g.prazo - ld AS dias, q.pct INTO x
          FROM goals g CROSS JOIN LATERAL (
            SELECT CASE WHEN g.modo_progresso = 'numerico'
                        THEN CASE WHEN coalesce(g.valor_alvo, 0) = 0 THEN 0 ELSE least(100, g.valor_atual / g.valor_alvo * 100) END
                        ELSE coalesce((SELECT 100.0 * count(*) FILTER (WHERE m.concluido) / nullif(count(*), 0) FROM goal_milestones m WHERE m.goal_id = g.id), 0)
                   END AS pct) q
          WHERE g.user_id = r.user_id AND g.estado = 'ativo' AND g.prazo - ld IN (7, 2) AND q.pct < 70
          ORDER BY g.prazo, g.criado_em LIMIT 1;
          IF FOUND THEN
            cand := cand || jsonb_build_object('rank', 6, 'tipo', 'objetivo_prazo', 'ref', x.id::text || ':' || x.dias::text, 'payload',
              jsonb_build_object('goal', x.titulo, 'days', x.dias, 'pct', floor(x.pct)::int));
          END IF;
        END IF;

        -- 7. Monthly tasks still open in the last 3 days of the month, grouped.
        IF ld >= me - 2
           AND NOT EXISTS (SELECT 1 FROM notification_log l WHERE l.user_id = r.user_id AND l.tipo = 'mensal_fecho' AND l.data = ld) THEN
          n := 0; first_item := NULL;
          FOR x IN
            SELECT t.titulo, k.feitas, k.meta, t.criado_em
            FROM tasks t CROSS JOIN LATERAL (
              SELECT CASE WHEN t.modo_recorrencia = 'dia_do_mes'
                       THEN (SELECT count(*)::int FROM generate_series(ms, me, interval '1 day') g WHERE is_month_day(g::date, t.dias_do_mes)
                               AND EXISTS (SELECT 1 FROM task_completions tc WHERE tc.task_id = t.id AND tc.data IN (g::date, g::date + 1)))
                       ELSE (SELECT count(*)::int FROM task_completions tc WHERE tc.task_id = t.id AND tc.data BETWEEN ms AND ld) END AS feitas,
                     CASE WHEN t.modo_recorrencia = 'dia_do_mes'
                       THEN (SELECT count(*)::int FROM generate_series(ms, me, interval '1 day') g WHERE is_month_day(g::date, t.dias_do_mes))
                       ELSE t.meta_vezes END AS meta,
                     CASE WHEN t.modo_recorrencia = 'dia_do_mes'
                       -- A fixed day is still open today, later this month, or yesterday (it can be done until the end of the next day).
                       THEN EXISTS (SELECT 1 FROM generate_series(yd, me, interval '1 day') g WHERE is_month_day(g::date, t.dias_do_mes)
                               AND NOT EXISTS (SELECT 1 FROM task_completions tc WHERE tc.task_id = t.id AND tc.data IN (g::date, g::date + 1)))
                       ELSE (SELECT count(*) FROM task_completions tc WHERE tc.task_id = t.id AND tc.data BETWEEN ms AND ld) < t.meta_vezes
                         AND (SELECT count(*) FROM generate_series(ld, me, interval '1 day') g
                              WHERE extract(dow FROM g)::smallint = ANY(t.dias_da_semana)
                                AND NOT EXISTS (SELECT 1 FROM task_completions tc WHERE tc.task_id = t.id AND tc.data = g::date))
                             >= t.meta_vezes - (SELECT count(*) FROM task_completions tc WHERE tc.task_id = t.id AND tc.data BETWEEN ms AND ld)
                     END AS aberta) k
            WHERE t.user_id = r.user_id AND t.ativa AND t.tipo_periodo = 'mensal' AND k.aberta
            ORDER BY k.meta - k.feitas, t.criado_em
          LOOP
            n := n + 1;
            IF first_item IS NULL THEN first_item := jsonb_build_object('task', x.titulo, 'done', x.feitas, 'goal', x.meta); END IF;
          END LOOP;
          IF n > 0 THEN
            cand := cand || jsonb_build_object('rank', 7, 'tipo', 'mensal_fecho', 'ref', '', 'payload',
              first_item || jsonb_build_object('count', n, 'days', me - ld + 1));
          END IF;
        END IF;
      END IF;

      -- 8. Streak milestone reached yesterday: 08:00 the day after, or later that day once the cap leaves room for it.
      IF r.streak_congelamentos AND tm >= time '08:00'
         AND NOT EXISTS (SELECT 1 FROM notification_log l WHERE l.user_id = r.user_id AND l.tipo = 'marco_streak' AND l.data = ld) THEN
        mstreak := CASE WHEN r.ultimo_dia_completo = yd THEN r.streak_atual
                        WHEN r.ultimo_dia_completo = ld AND coalesce((SELECT d.cumprido FROM daily_summaries d WHERE d.user_id = r.user_id AND d.data = yd), false) THEN r.streak_atual - 1
                        ELSE 0 END;
        IF mstreak IN (7, 14, 30, 60, 100) OR (mstreak >= 150 AND mstreak % 50 = 0) THEN
          cand := cand || jsonb_build_object('rank', 8, 'tipo', 'marco_streak', 'ref', mstreak::text, 'payload', jsonb_build_object('streak', mstreak));
        END IF;
      END IF;

      -- 9. Week summary (Sunday 19:00), only with at least one completion and while the coach is off.
      IF r.resumo_semana AND extract(isodow FROM ld) = 7 AND tm >= time '19:00' AND tm < time '19:30' AND NOT feature_on('coach')
         AND NOT EXISTS (SELECT 1 FROM notification_log l WHERE l.user_id = r.user_id AND l.tipo = 'resumo_semana' AND l.data = ld) THEN
        SELECT count(*)::int INTO wk_done FROM task_completions tc WHERE tc.user_id = r.user_id AND tc.data BETWEEN ws AND ld;
        IF wk_done > 0 THEN
          SELECT coalesce(sum(tasks_due_count(r.user_id, g::date, tz)), 0)::int INTO wk_total FROM generate_series(ws, ld, interval '1 day') g;
          wk_total := wk_total + coalesce((SELECT sum(t.meta_vezes)::int FROM tasks t WHERE t.user_id = r.user_id AND t.ativa AND t.tipo_periodo = 'semanal'), 0);
          SELECT greatest(coalesce(sum(a.delta), 0), 0)::int INTO wk_xp FROM xp_activity a WHERE a.user_id = r.user_id AND a.day BETWEEN ws AND ld;
          SELECT count(*)::int INTO wk_days FROM daily_summaries d WHERE d.user_id = r.user_id AND d.data BETWEEN ws AND ld AND d.cumprido;
          cand := cand || jsonb_build_object('rank', 9, 'tipo', 'resumo_semana', 'ref', '', 'payload',
            jsonb_build_object('done', wk_done, 'total', greatest(wk_total, wk_done), 'xp', wk_xp, 'days', wk_days));
        END IF;
      END IF;
    END IF;

    CONTINUE WHEN jsonb_array_length(cand) = 0;
    SELECT count(*)::int INTO sent FROM notification_log l WHERE l.user_id = r.user_id AND l.data = ld AND l.tipo = ANY(engagement);
    emitted := 0;
    FOR c IN SELECT e FROM jsonb_array_elements(cand) e ORDER BY (e->>'rank')::int LOOP
      rk := (c->>'rank')::int;
      -- Keep room for higher-priority notifications that can still come later today.
      reserved := (p_freeze AND rk > 1)::int + (p_last AND rk > 2)::int + (p_evening AND rk > 3)::int + (p_morning AND rk > 4)::int;
      IF sent + emitted + reserved < 3 THEN
        emitted := emitted + 1;
        RETURN QUERY SELECT r.user_id, r.lang, c->>'tipo', coalesce(c->>'ref', ''), ld, coalesce(c->'payload', '{}'::jsonb);
      END IF;
    END LOOP;
  END LOOP;
END $function$;
REVOKE ALL ON FUNCTION public.notifications_due(timestamp with time zone) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.notifications_due(timestamp with time zone) TO service_role;
