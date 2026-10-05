create type public.tipo_periodo as enum ('diaria','semanal','mensal');
create type public.modo_recorrencia as enum ('dias_fixos','x_por_periodo','dia_do_mes');
create type public.goal_tamanho as enum ('pequeno','medio','grande','epico');
create type public.goal_modo as enum ('marcos','numerico');
create type public.goal_estado as enum ('ativo','concluido','arquivado');

-- GOALS
create table public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  titulo text not null check (char_length(titulo) between 1 and 120),
  descricao text,
  category_id uuid references public.categories(id) on delete set null,
  prazo date,
  tamanho public.goal_tamanho not null default 'medio',
  xp_total integer not null default 250,
  modo_progresso public.goal_modo not null default 'marcos',
  valor_alvo numeric,
  valor_atual numeric not null default 0,
  unidade text,
  estado public.goal_estado not null default 'ativo',
  xp_conclusao integer not null default 0,
  concluido_em timestamptz,
  criado_em timestamptz not null default now()
);
grant select on public.goals to authenticated;
grant insert (titulo, descricao, category_id, prazo, tamanho, modo_progresso, valor_alvo, unidade) on public.goals to authenticated;
grant update (titulo, descricao, category_id, prazo, tamanho, modo_progresso, valor_alvo, unidade) on public.goals to authenticated;
grant all on public.goals to service_role;
alter table public.goals enable row level security;
create policy "own goals select" on public.goals for select to authenticated using (auth.uid() = user_id);
create policy "own goals insert" on public.goals for insert to authenticated with check (auth.uid() = user_id);
create policy "own active goals update" on public.goals for update to authenticated using (auth.uid() = user_id and estado = 'ativo') with check (auth.uid() = user_id);

create table public.goal_milestones (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid not null references public.goals(id) on delete cascade,
  user_id uuid not null default auth.uid(),
  titulo text not null check (char_length(titulo) between 1 and 120),
  ordem integer not null default 0,
  concluido boolean not null default false,
  concluido_em timestamptz,
  xp integer not null default 0,
  criado_em timestamptz not null default now()
);
create index on public.goal_milestones(goal_id);
grant select, delete on public.goal_milestones to authenticated;
grant insert (goal_id, titulo, ordem) on public.goal_milestones to authenticated;
grant update (titulo, ordem) on public.goal_milestones to authenticated;
grant all on public.goal_milestones to service_role;
alter table public.goal_milestones enable row level security;
create policy "own milestones select" on public.goal_milestones for select to authenticated using (auth.uid() = user_id);
create policy "own milestones insert" on public.goal_milestones for insert to authenticated
  with check (auth.uid() = user_id and exists (select 1 from public.goals g where g.id = goal_id and g.user_id = auth.uid() and g.estado = 'ativo'));
create policy "own milestones update" on public.goal_milestones for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own open milestones delete" on public.goal_milestones for delete to authenticated
  using (auth.uid() = user_id and not concluido and exists (select 1 from public.goals g where g.id = goal_id and g.estado = 'ativo'));

-- TASKS / COMPLETIONS / PROFILES (additive)
alter table public.tasks
  add column tipo_periodo public.tipo_periodo not null default 'diaria',
  add column modo_recorrencia public.modo_recorrencia not null default 'dias_fixos',
  add column meta_vezes integer not null default 1,
  add column dias_do_mes smallint[] not null default '{}',
  add column goal_id uuid references public.goals(id) on delete set null;
alter table public.task_completions add column bonus_xp integer not null default 0;
alter table public.profiles add column ultima_semana_vista date;
grant update (ultima_semana_vista) on public.profiles to authenticated;

-- HELPERS
create or replace function public.goal_xp_for(_t public.goal_tamanho) returns integer language sql immutable set search_path = public as $$
  select case _t when 'pequeno' then 100 when 'medio' then 250 when 'grande' then 500 else 1000 end $$;

create or replace function public.week_start(_d date) returns date language sql immutable set search_path = public as $$
  select _d - (extract(isodow from _d)::int - 1) $$;

create or replace function public.is_month_day(_d date, _days smallint[]) returns boolean language sql immutable set search_path = public as $$
  select extract(day from _d)::smallint = any(_days)
    or (0::smallint = any(_days) and _d = (date_trunc('month', _d) + interval '1 month - 1 day')::date) $$;

create or replace function public.tasks_due_count(_uid uuid, _d date, _tz text) returns integer
language sql stable security definer set search_path = public as $$
  select count(*)::int from public.tasks t
  where t.user_id = _uid and t.ativa and t.tipo_periodo = 'diaria'
    and extract(dow from _d)::smallint = any(t.dias_da_semana)
    and (t.criado_em at time zone _tz)::date <= _d $$;

create or replace function public.tasks_set_xp() returns trigger language plpgsql set search_path = public as $$
begin
  new.xp := public.xp_for(new.dificuldade);
  new.user_id := auth.uid();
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
  if coalesce(array_length(new.dias_da_semana, 1), 0) = 0 then new.dias_da_semana := '{0,1,2,3,4,5,6}'; end if;
  if new.goal_id is not null and not exists (select 1 from public.goals g where g.id = new.goal_id and g.user_id = auth.uid()) then
    raise exception 'invalid goal';
  end if;
  return new;
end $$;

create or replace function public.goals_before_write() returns trigger language plpgsql set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    new.user_id := auth.uid(); new.estado := 'ativo'; new.valor_atual := 0; new.concluido_em := null; new.xp_conclusao := 0;
  end if;
  new.xp_total := public.goal_xp_for(new.tamanho);
  return new;
end $$;
create trigger goals_before_write before insert or update on public.goals for each row execute function public.goals_before_write();

create or replace function public.goal_recalc_milestones(_goal uuid) returns void language plpgsql security definer set search_path = public as $$
declare n integer; tot integer;
begin
  select count(*) into n from public.goal_milestones where goal_id = _goal;
  select xp_total into tot from public.goals where id = _goal;
  if n > 0 and tot is not null then
    update public.goal_milestones set xp = floor(tot / 2.0 / n)::int where goal_id = _goal and not concluido;
  end if;
end $$;

create or replace function public.milestones_before_insert() returns trigger language plpgsql set search_path = public as $$
begin
  new.user_id := auth.uid(); new.concluido := false; new.concluido_em := null; new.xp := 0;
  return new;
end $$;
create trigger milestones_before_insert before insert on public.goal_milestones for each row execute function public.milestones_before_insert();

create or replace function public.milestones_after_change() returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.goal_recalc_milestones(coalesce(new.goal_id, old.goal_id));
  return null;
end $$;
create trigger milestones_after_change after insert or delete on public.goal_milestones for each row execute function public.milestones_after_change();

create or replace function public.goals_after_update() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.tamanho is distinct from old.tamanho then perform public.goal_recalc_milestones(new.id); end if;
  return null;
end $$;
create trigger goals_after_update after update on public.goals for each row execute function public.goals_after_update();

create or replace function public.apply_xp(_uid uuid, _delta integer) returns jsonb language plpgsql security definer set search_path = public as $$
declare p public.profiles; nl integer;
begin
  select * into p from public.profiles where id = _uid for update;
  p.xp_total := greatest(p.xp_total + _delta, 0);
  nl := public.level_from_xp(p.xp_total);
  update public.profiles set xp_total = p.xp_total, nivel = nl where id = _uid;
  return jsonb_build_object('leveled_up', nl > p.nivel, 'nivel', nl, 'xp_total', p.xp_total);
end $$;

create or replace function public.goal_check_completion(_goal uuid) returns integer language plpgsql security definer set search_path = public as $$
declare g public.goals; n integer; ndone integer; per integer; extra integer := 0; done boolean;
begin
  select * into g from public.goals where id = _goal for update;
  if g.estado <> 'ativo' then return 0; end if;
  select count(*), count(*) filter (where concluido) into n, ndone from public.goal_milestones where goal_id = _goal;
  if g.modo_progresso = 'marcos' then
    done := n > 0 and ndone = n;
  else
    done := coalesce(g.valor_alvo, 0) > 0 and g.valor_atual >= g.valor_alvo;
  end if;
  if not done then return 0; end if;
  per := case when n > 0 then floor(g.xp_total / 2.0 / n)::int else 0 end;
  if n > ndone then
    update public.goal_milestones set concluido = true, concluido_em = now(), xp = per where goal_id = _goal and not concluido;
    extra := (n - ndone) * per;
  end if;
  update public.goals set estado = 'concluido', concluido_em = now(), xp_conclusao = g.xp_total - n * per where id = _goal;
  return extra + g.xp_total - n * per;
end $$;

create or replace function public.toggle_milestone(_id uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); m public.goal_milestones; g public.goals; n integer; delta integer; goal_xp integer := 0;
begin
  if uid is null then raise exception 'not authenticated'; end if;
  select * into m from public.goal_milestones where id = _id and user_id = uid for update;
  if not found then raise exception 'milestone not found'; end if;
  select * into g from public.goals where id = m.goal_id for update;
  if g.estado <> 'ativo' then raise exception 'goal locked'; end if;
  if m.concluido then
    update public.goal_milestones set concluido = false, concluido_em = null where id = _id;
    delta := -m.xp;
    perform public.goal_recalc_milestones(g.id);
  else
    select count(*) into n from public.goal_milestones where goal_id = g.id;
    delta := floor(g.xp_total / 2.0 / n)::int;
    update public.goal_milestones set concluido = true, concluido_em = now(), xp = delta where id = _id;
    goal_xp := public.goal_check_completion(g.id);
  end if;
  return public.apply_xp(uid, delta + goal_xp) || jsonb_build_object(
    'completed', not m.concluido, 'xp_gained', delta, 'goal_completed', goal_xp > 0, 'goal_xp', goal_xp);
end $$;

create or replace function public.set_goal_value(_goal uuid, _valor numeric) returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); g public.goals; goal_xp integer;
begin
  if uid is null then raise exception 'not authenticated'; end if;
  select * into g from public.goals where id = _goal and user_id = uid for update;
  if not found then raise exception 'goal not found'; end if;
  if g.estado <> 'ativo' then raise exception 'goal locked'; end if;
  update public.goals set valor_atual = greatest(coalesce(_valor, 0), 0) where id = _goal;
  goal_xp := public.goal_check_completion(_goal);
  return public.apply_xp(uid, goal_xp) || jsonb_build_object('goal_completed', goal_xp > 0, 'goal_xp', goal_xp);
end $$;

create or replace function public.set_goal_archived(_goal uuid, _archived boolean) returns void language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not authenticated'; end if;
  update public.goals
    set estado = case when _archived then 'arquivado'::public.goal_estado
                      when concluido_em is not null then 'concluido'::public.goal_estado
                      else 'ativo'::public.goal_estado end
  where id = _goal and user_id = uid;
end $$;

create or replace function public.toggle_task(_task_id uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid(); p public.profiles; t public.tasks; today date; existing public.task_completions;
  mult numeric; xp_delta integer := 0; pbonus integer := 0; due integer := 0; done integer := 0; s public.daily_summaries;
  bonus_delta integer := 0; old_level integer; new_level integer; completed boolean; met boolean;
  pstart date; cnt integer := 0;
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

  select * into existing from public.task_completions where task_id = _task_id and data = today;
  if existing.id is not null then
    delete from public.task_completions where id = existing.id;
    xp_delta := -existing.xp_ganho; pbonus := -existing.bonus_xp; completed := false;
  else
    if t.tipo_periodo = 'mensal' and t.modo_recorrencia = 'dia_do_mes' then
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
    insert into public.task_completions (task_id, user_id, data, xp_ganho, bonus_xp) values (_task_id, uid, today, xp_delta, pbonus);
    completed := true;
  end if;

  if t.tipo_periodo = 'diaria' then
    insert into public.daily_summaries (user_id, data) values (uid, today) on conflict do nothing;
    select * into s from public.daily_summaries where user_id = uid and data = today;
    due := public.tasks_due_count(uid, today, p.fuso_horario);
    select count(*) into done from public.task_completions c join public.tasks tt on tt.id = c.task_id
      where c.user_id = uid and c.data = today and tt.ativa and tt.tipo_periodo = 'diaria';
    if due > 0 and done >= due and s.bonus = 0 then bonus_delta := 50;
    elsif done < due and s.bonus > 0 then bonus_delta := -s.bonus; end if;
    met := due > 0 and (done::numeric / due) * 100 >= p.minimo_streak;
    if met and not s.cumprido then
      p.streak_atual := p.streak_atual + 1;
      p.streak_recorde := greatest(p.streak_recorde, p.streak_atual);
      p.ultimo_dia_completo := today;
    elsif not met and s.cumprido then
      p.streak_atual := greatest(p.streak_atual - 1, 0);
      p.ultimo_dia_completo := (select max(data) from public.daily_summaries where user_id = uid and cumprido and data < today);
    end if;
    update public.daily_summaries set cumprido = met, bonus = bonus + bonus_delta where user_id = uid and data = today;
  else
    select count(*) into cnt from public.task_completions where task_id = _task_id and data between pstart and today;
  end if;

  p.xp_total := greatest(p.xp_total + xp_delta + pbonus + bonus_delta, 0);
  new_level := public.level_from_xp(p.xp_total);
  update public.profiles set xp_total = p.xp_total, nivel = new_level, streak_atual = p.streak_atual,
    streak_recorde = p.streak_recorde, ultimo_dia_completo = p.ultimo_dia_completo where id = uid;

  return jsonb_build_object('completed', completed, 'xp_gained', xp_delta, 'bonus', bonus_delta,
    'period_bonus', pbonus, 'period_count', cnt, 'meta', t.meta_vezes,
    'leveled_up', new_level > old_level, 'nivel', new_level, 'xp_total', p.xp_total,
    'streak', p.streak_atual, 'done', done, 'due', due);
end $$;

create or replace function public.period_days(_from date, _to date)
returns table (dia date, due integer, done integer, cumprido boolean, xp integer)
language sql stable security definer set search_path = public as $$
  with p as (select coalesce(fuso_horario, 'Europe/Lisbon') as tz from public.profiles where id = auth.uid()),
  d as (select generate_series(_from, least(_to, _from + 62), interval '1 day')::date as dia)
  select d.dia,
    public.tasks_due_count(auth.uid(), d.dia, p.tz),
    (select count(*)::int from public.task_completions c join public.tasks t on t.id = c.task_id
       where c.user_id = auth.uid() and c.data = d.dia and t.tipo_periodo = 'diaria'),
    coalesce((select s.cumprido from public.daily_summaries s where s.user_id = auth.uid() and s.data = d.dia), false),
    (coalesce((select sum(c.xp_ganho + c.bonus_xp) from public.task_completions c where c.user_id = auth.uid() and c.data = d.dia), 0)
     + coalesce((select s.bonus from public.daily_summaries s where s.user_id = auth.uid() and s.data = d.dia), 0)
     + coalesce((select sum(m.xp) from public.goal_milestones m where m.user_id = auth.uid() and m.concluido
                  and (m.concluido_em at time zone p.tz)::date = d.dia), 0)
     + coalesce((select sum(g.xp_conclusao) from public.goals g where g.user_id = auth.uid() and g.concluido_em is not null
                  and (g.concluido_em at time zone p.tz)::date = d.dia), 0))::int
  from d cross join p
  order by d.dia
$$;

revoke execute on function public.apply_xp(uuid, integer) from public, anon, authenticated;
revoke execute on function public.goal_check_completion(uuid) from public, anon, authenticated;
revoke execute on function public.goal_recalc_milestones(uuid) from public, anon, authenticated;
revoke execute on function public.milestones_after_change() from public, anon, authenticated;
revoke execute on function public.goals_after_update() from public, anon, authenticated;
revoke execute on function public.toggle_milestone(uuid) from public, anon;
revoke execute on function public.set_goal_value(uuid, numeric) from public, anon;
revoke execute on function public.set_goal_archived(uuid, boolean) from public, anon;
revoke execute on function public.period_days(date, date) from public, anon;
revoke execute on function public.toggle_task(uuid) from public, anon;
grant execute on function public.toggle_milestone(uuid) to authenticated;
grant execute on function public.set_goal_value(uuid, numeric) to authenticated;
grant execute on function public.set_goal_archived(uuid, boolean) to authenticated;
grant execute on function public.period_days(date, date) to authenticated;
grant execute on function public.toggle_task(uuid) to authenticated;