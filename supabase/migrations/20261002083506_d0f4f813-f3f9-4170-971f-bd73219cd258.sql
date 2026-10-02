create type public.dificuldade as enum ('facil','media','dificil','epica');

create table public.profiles (
  id uuid primary key,
  nome text not null default '',
  avatar text not null default '🧙',
  idioma text not null default 'pt-PT',
  xp_total integer not null default 0,
  nivel integer not null default 1,
  streak_atual integer not null default 0,
  streak_recorde integer not null default 0,
  ultimo_dia_completo date,
  ultimo_dia_avaliado date,
  minimo_streak integer not null default 70 check (minimo_streak between 50 and 100),
  fuso_horario text not null default 'Europe/Lisbon',
  onboarded boolean not null default false,
  criado_em timestamptz not null default now()
);
grant select on public.profiles to authenticated;
grant update (nome, avatar, idioma, minimo_streak, fuso_horario, onboarded) on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "own profile select" on public.profiles for select to authenticated using (auth.uid() = id);
create policy "own profile update" on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  nome text not null,
  emoji text not null default '⭐',
  cor text not null default '#a855f7',
  criado_em timestamptz not null default now()
);
grant select, insert, update, delete on public.categories to authenticated;
grant all on public.categories to service_role;
alter table public.categories enable row level security;
create policy "own categories" on public.categories for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  titulo text not null,
  descricao text,
  category_id uuid references public.categories(id) on delete set null,
  dificuldade public.dificuldade not null default 'facil',
  xp integer not null default 10,
  dias_da_semana smallint[] not null default '{0,1,2,3,4,5,6}',
  hora_lembrete time,
  ativa boolean not null default true,
  criado_em timestamptz not null default now()
);
grant select, insert, update, delete on public.tasks to authenticated;
grant all on public.tasks to service_role;
alter table public.tasks enable row level security;
create policy "own tasks" on public.tasks for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table public.task_completions (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks(id) on delete cascade,
  user_id uuid not null,
  data date not null,
  xp_ganho integer not null,
  criado_em timestamptz not null default now(),
  unique (task_id, data)
);
grant select on public.task_completions to authenticated;
grant all on public.task_completions to service_role;
alter table public.task_completions enable row level security;
create policy "own completions select" on public.task_completions for select to authenticated using (auth.uid() = user_id);

create table public.daily_summaries (
  user_id uuid not null,
  data date not null,
  cumprido boolean not null default false,
  bonus integer not null default 0,
  primary key (user_id, data)
);
grant select on public.daily_summaries to authenticated;
grant all on public.daily_summaries to service_role;
alter table public.daily_summaries enable row level security;
create policy "own summaries select" on public.daily_summaries for select to authenticated using (auth.uid() = user_id);

-- XP from difficulty
create or replace function public.xp_for(_d public.dificuldade) returns integer language sql immutable set search_path = public as $$
  select case _d when 'facil' then 10 when 'media' then 20 when 'dificil' then 35 else 50 end
$$;

create or replace function public.tasks_set_xp() returns trigger language plpgsql set search_path = public as $$
begin
  new.xp := public.xp_for(new.dificuldade);
  new.user_id := auth.uid();
  return new;
end $$;
create trigger tasks_set_xp before insert or update on public.tasks for each row execute function public.tasks_set_xp();

-- level from total XP: N->N+1 needs round(100*N^1.4)
create or replace function public.level_from_xp(_xp integer) returns integer language plpgsql immutable set search_path = public as $$
declare n integer := 1; rest integer := _xp;
begin
  while rest >= round(100 * power(n, 1.4)) loop
    rest := rest - round(100 * power(n, 1.4))::int;
    n := n + 1;
  end loop;
  return n;
end $$;

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, idioma)
  values (new.id, coalesce(new.raw_user_meta_data->>'idioma', 'pt-PT'));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create or replace function public.local_today(_tz text) returns date language sql stable set search_path = public as $$
  select (now() at time zone coalesce(_tz, 'Europe/Lisbon'))::date
$$;

-- count tasks applicable on a date
create or replace function public.tasks_due_count(_uid uuid, _d date, _tz text) returns integer language sql stable security definer set search_path = public as $$
  select count(*)::int from public.tasks t
  where t.user_id = _uid and t.ativa
    and extract(dow from _d)::smallint = any(t.dias_da_semana)
    and (t.criado_em at time zone _tz)::date <= _d
$$;

-- Evaluate past days; break streak if a day with tasks was not fulfilled
create or replace function public.sync_streak() returns jsonb language plpgsql security definer set search_path = public as $$
declare
  p public.profiles; uid uuid := auth.uid(); today date; d date; broken boolean := false; lost integer := 0;
begin
  if uid is null then raise exception 'not authenticated'; end if;
  select * into p from public.profiles where id = uid for update;
  today := public.local_today(p.fuso_horario);
  d := coalesce(p.ultimo_dia_avaliado + 1, (p.criado_em at time zone p.fuso_horario)::date);
  while d < today loop
    if not exists (select 1 from public.daily_summaries s where s.user_id = uid and s.data = d and s.cumprido)
       and public.tasks_due_count(uid, d, p.fuso_horario) > 0 then
      if p.streak_atual > 0 then broken := true; lost := p.streak_atual; end if;
      p.streak_atual := 0;
    end if;
    d := d + 1;
  end loop;
  update public.profiles set streak_atual = p.streak_atual, ultimo_dia_avaliado = today - 1 where id = uid;
  return jsonb_build_object('broken', broken, 'lost', lost, 'today', today);
end $$;

create or replace function public.toggle_task(_task_id uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid(); p public.profiles; t public.tasks; today date; existing public.task_completions;
  mult numeric; gained integer := 0; due integer; done integer; s public.daily_summaries;
  bonus_delta integer := 0; old_level integer; new_level integer; completed boolean; met boolean;
begin
  if uid is null then raise exception 'not authenticated'; end if;
  perform public.sync_streak();
  select * into p from public.profiles where id = uid for update;
  select * into t from public.tasks where id = _task_id and user_id = uid;
  if not found then raise exception 'task not found'; end if;
  today := public.local_today(p.fuso_horario);
  if not (extract(dow from today)::smallint = any(t.dias_da_semana)) or not t.ativa then
    raise exception 'task not due today';
  end if;
  old_level := p.nivel;

  select * into existing from public.task_completions where task_id = _task_id and data = today;
  if found then
    delete from public.task_completions where id = existing.id;
    gained := -existing.xp_ganho; completed := false;
  else
    mult := case when p.streak_atual >= 100 then 2 when p.streak_atual >= 30 then 1.5 when p.streak_atual >= 7 then 1.2 else 1 end;
    gained := round(t.xp * mult)::int;
    insert into public.task_completions (task_id, user_id, data, xp_ganho) values (_task_id, uid, today, gained);
    completed := true;
  end if;

  insert into public.daily_summaries (user_id, data) values (uid, today) on conflict do nothing;
  select * into s from public.daily_summaries where user_id = uid and data = today;
  due := public.tasks_due_count(uid, today, p.fuso_horario);
  select count(*) into done from public.task_completions c join public.tasks tt on tt.id = c.task_id
    where c.user_id = uid and c.data = today and tt.ativa;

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
  p.xp_total := greatest(p.xp_total + gained + bonus_delta, 0);
  new_level := public.level_from_xp(p.xp_total);
  update public.profiles set xp_total = p.xp_total, nivel = new_level, streak_atual = p.streak_atual,
    streak_recorde = p.streak_recorde, ultimo_dia_completo = p.ultimo_dia_completo where id = uid;

  return jsonb_build_object('completed', completed, 'xp_gained', gained, 'bonus', bonus_delta,
    'leveled_up', new_level > old_level, 'nivel', new_level, 'xp_total', p.xp_total,
    'streak', p.streak_atual, 'done', done, 'due', due);
end $$;

revoke execute on function public.sync_streak() from public, anon;
revoke execute on function public.toggle_task(uuid) from public, anon;
revoke execute on function public.tasks_due_count(uuid, date, text) from public, anon, authenticated;
grant execute on function public.sync_streak() to authenticated;
grant execute on function public.toggle_task(uuid) to authenticated;