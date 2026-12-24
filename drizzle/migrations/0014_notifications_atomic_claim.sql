-- Recheck eligibility and serialize per-user claims before recording a notification.
CREATE OR REPLACE FUNCTION public.claim_notification(_uid uuid, _tipo text, _ref text, _dia date)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
 n integer; tz text; engagement constant text[] := ARRAY['congelamento','ultima_hora','noite','manha','meta_semana','objetivo_prazo','mensal_fecho','marco_streak','resumo_semana','regresso'];
BEGIN
 -- A concurrent scheduler must not spend the same last slot twice.
 PERFORM pg_advisory_xact_lock(hashtextextended(_uid::text, 41));
 SELECT coalesce(p.fuso_horario, 'Europe/Lisbon') INTO tz FROM profiles p WHERE p.id = _uid;
 IF tz IS NULL OR _dia <> (clock_timestamp() AT TIME ZONE tz)::date THEN RETURN false; END IF;
 IF _tipo = ANY(engagement) THEN
   IF EXISTS (SELECT 1 FROM notification_log l WHERE l.user_id = _uid AND l.tipo = _tipo AND l.data = _dia)
      OR (SELECT count(*) FROM notification_log l WHERE l.user_id = _uid AND l.data = _dia AND l.tipo = ANY(engagement)) >= 3 THEN RETURN false; END IF;
 END IF;
 -- The SQL decision functions re-evaluate switches, quiet hours, completion state,
 -- absence, per-day cap and priority immediately before the claim, not from an earlier batch.
 IF _tipo = ANY(engagement) OR _tipo = 'tarefa' THEN
   IF NOT EXISTS (SELECT 1 FROM notifications_due(clock_timestamp()) d
                  WHERE d.user_id = _uid AND d.tipo = _tipo AND d.referencia = coalesce(_ref, '') AND d.dia = _dia) THEN RETURN false; END IF;
 ELSE
   IF NOT EXISTS (SELECT 1 FROM social_notifications_due(clock_timestamp()) d
                  WHERE d.user_id = _uid AND d.tipo = _tipo AND d.referencia = coalesce(_ref, '') AND d.dia = _dia) THEN RETURN false; END IF;
 END IF;
 INSERT INTO notification_log(user_id, tipo, referencia, data) VALUES (_uid, _tipo, coalesce(_ref, ''), _dia) ON CONFLICT DO NOTHING;
 GET DIAGNOSTICS n = ROW_COUNT;
 RETURN n > 0;
END $function$;
REVOKE ALL ON FUNCTION public.claim_notification(uuid,text,text,date) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_notification(uuid,text,text,date) TO service_role;
