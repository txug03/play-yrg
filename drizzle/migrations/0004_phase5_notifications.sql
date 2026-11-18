CREATE TABLE public.push_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  endpoint text NOT NULL UNIQUE,
  p256dh text NOT NULL,
  auth text NOT NULL,
  user_agent text,
  criado_em timestamptz NOT NULL DEFAULT now(),
  ultimo_sucesso timestamptz
);
CREATE INDEX push_subscriptions_user_idx ON public.push_subscriptions(user_id);
GRANT SELECT, INSERT, DELETE ON public.push_subscriptions TO authenticated;
GRANT ALL ON public.push_subscriptions TO service_role;
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own subs select" ON public.push_subscriptions FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "own subs insert" ON public.push_subscriptions FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own subs delete" ON public.push_subscriptions FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE TABLE public.notification_settings (
  user_id uuid PRIMARY KEY DEFAULT auth.uid(),
  ativo boolean NOT NULL DEFAULT false,
  lembrete_tarefas boolean NOT NULL DEFAULT true,
  alerta_noite boolean NOT NULL DEFAULT true,
  hora_alerta_noite time NOT NULL DEFAULT '21:00',
  resumo_manha boolean NOT NULL DEFAULT true,
  hora_resumo_manha time NOT NULL DEFAULT '08:00',
  silencio_inicio time NOT NULL DEFAULT '22:30',
  silencio_fim time NOT NULL DEFAULT '07:30',
  atualizado_em timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.notification_settings TO authenticated;
GRANT ALL ON public.notification_settings TO service_role;
ALTER TABLE public.notification_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own notif settings select" ON public.notification_settings FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "own notif settings insert" ON public.notification_settings FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own notif settings update" ON public.notification_settings FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TABLE public.notification_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  tipo text NOT NULL,
  referencia text NOT NULL DEFAULT '',
  data date NOT NULL,
  enviada_em timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, tipo, referencia, data)
);
GRANT SELECT ON public.notification_log TO authenticated;
GRANT ALL ON public.notification_log TO service_role;
ALTER TABLE public.notification_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own notif log select" ON public.notification_log FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.in_quiet_hours(_t time, _start time, _end time)
RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT CASE WHEN _start = _end THEN false
              WHEN _start < _end THEN _t >= _start AND _t < _end
              ELSE _t >= _start OR _t < _end END $$;

-- Server-only: returns notifications due now for every opted-in user (one row per task reminder, one per digest).
CREATE OR REPLACE FUNCTION public.notifications_due(_now timestamptz DEFAULT now())
RETURNS TABLE(user_id uuid, idioma text, tipo text, referencia text, dia date, payload jsonb)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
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
      SELECT count(*) INTO done FROM task_completions c JOIN tasks t ON t.id = c.task_id
        WHERE c.user_id = r.user_id AND c.data = ld AND t.ativa AND t.tipo_periodo = 'diaria';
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
            WHERE t.user_id = r.user_id AND t.ativa AND t.tipo_periodo = 'diaria'
              AND extract(dow FROM ld)::smallint = ANY(t.dias_da_semana)
              AND NOT EXISTS (SELECT 1 FROM task_completions c WHERE c.task_id = t.id AND c.data = ld)
            ORDER BY t.dificuldade DESC, t.criado_em LIMIT 1;
          RETURN QUERY SELECT r.user_id, r.lang, 'manha'::text, ''::text, ld,
            jsonb_build_object('total', due, 'principal', hard.titulo, 'badge', greatest(due - done, 0));
        END IF;
      END IF;
    END IF;
  END LOOP;
END $$;
REVOKE ALL ON FUNCTION public.notifications_due(timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.notifications_due(timestamptz) TO service_role;

-- Server-only idempotency gate: true only for the first claim of (user, type, reference, day).
CREATE OR REPLACE FUNCTION public.claim_notification(_uid uuid, _tipo text, _ref text, _dia date)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n integer;
BEGIN
  INSERT INTO notification_log(user_id, tipo, referencia, data) VALUES (_uid, _tipo, coalesce(_ref, ''), _dia) ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n > 0;
END $$;
REVOKE ALL ON FUNCTION public.claim_notification(uuid, text, text, date) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_notification(uuid, text, text, date) TO service_role;
