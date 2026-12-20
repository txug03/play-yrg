ALTER TYPE public.tipo_periodo ADD VALUE IF NOT EXISTS 'unica';
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS data_agendada date NULL;
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS hora_agendada time NULL;
CREATE INDEX IF NOT EXISTS tasks_user_data_agendada_idx ON public.tasks (user_id, data_agendada) WHERE data_agendada IS NOT NULL;