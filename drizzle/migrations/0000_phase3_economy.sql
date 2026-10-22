-- ===== Profiles: economy & freeze columns (server-owned, no client update grant) =====
alter table public.profiles
  add column if not exists moedas integer not null default 0,
  add column if not exists congelamentos integer not null default 1,
  add column if not exists congelamentos_mes date,
  add column if not exists freeze_dia date,
  add column if not exists freeze_streak integer not null default 0,
  add column if not exists equipados jsonb not null default '{}'::jsonb;
alter table public.profiles add constraint profiles_moedas_nonneg check (moedas >= 0);
alter table public.profiles add constraint profiles_congelamentos_range check (congelamentos between 0 and 2);

alter table public.task_completions add column if not exists moedas_ganhas integer not null default 0;
alter table public.daily_summaries add column if not exists moedas_bonus integer not null default 0;

-- ===== Coin ledger =====
create table public.coin_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  tipo text not null,
  quantidade integer not null,
  saldo_apos integer not null,
  motivo text not null,
  ref_tipo text,
  ref_id text,
  idem_key text,
  criado_em timestamptz not null default now(),
  unique (user_id, idem_key)
);
create index coin_transactions_user_idx on public.coin_transactions (user_id, criado_em desc);
grant select on public.coin_transactions to authenticated;
grant all on public.coin_transactions to service_role;
alter table public.coin_transactions enable row level security;
create policy "own coin tx select" on public.coin_transactions for select to authenticated using (auth.uid() = user_id);

-- ===== Shop catalog =====
create table public.shop_items (
  id text primary key,
  categoria text not null check (categoria in ('avatar','moldura','tema','efeito','som','titulo')),
  preco integer not null check (preco >= 0),
  preview text not null,
  permanente boolean not null default true,
  ativo boolean not null default true,
  ordem integer not null default 0
);
grant select on public.shop_items to authenticated;
grant all on public.shop_items to service_role;
alter table public.shop_items enable row level security;
create policy "shop readable" on public.shop_items for select to authenticated using (true);

insert into public.shop_items (id, categoria, preco, preview, ordem) values
  ('avatar_unicorn','avatar',30,'🦄',1),('avatar_alien','avatar',40,'👽',2),('avatar_dragon','avatar',60,'🐲',3),('avatar_crown','avatar',100,'👑',4),
  ('frame_neon','moldura',40,'neon',1),('frame_gold','moldura',80,'gold',2),('frame_fire','moldura',120,'fire',3),
  ('theme_emerald','tema',100,'emerald',1),('theme_sunset','tema',100,'sunset',2),('theme_ice','tema',150,'ice',3),
  ('effect_stars','efeito',60,'✨',1),('effect_hearts','efeito',60,'💖',2),('effect_fire','efeito',90,'🔥',3),
  ('sound_chime','som',50,'chime',1),('sound_arcade','som',50,'arcade',2),
  ('title_unstoppable','titulo',70,'unstoppable',1),('title_phoenix','titulo',90,'phoenix',2),('title_real_legend','titulo',150,'real_legend',3);

create table public.user_items (
  user_id uuid not null,
  item_id text not null references public.shop_items(id),
  criado_em timestamptz not null default now(),
  primary key (user_id, item_id)
);
grant select on public.user_items to authenticated;
grant all on public.user_items to service_role;
alter table public.user_items enable row level security;
create policy "own items select" on public.user_items for select to authenticated using (auth.uid() = user_id);

-- ===== Real-life rewards =====
create table public.life_rewards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  titulo text not null check (length(titulo) between 1 and 120),
  descricao text,
  nivel_necessario integer not null check (nivel_necessario between 1 and 999),
  desbloqueada_em timestamptz,
  resgatada_em timestamptz,
  criado_em timestamptz not null default now()
);
grant select, delete on public.life_rewards to authenticated;
grant insert (titulo, descricao, nivel_necessario) on public.life_rewards to authenticated;
grant update (titulo, descricao, nivel_necessario) on public.life_rewards to authenticated;
grant all on public.life_rewards to service_role;
alter table public.life_rewards enable row level security;
create policy "own rewards select" on public.life_rewards for select to authenticated using (auth.uid() = user_id);
create policy "own rewards insert" on public.life_rewards for insert to authenticated with check (auth.uid() = user_id);
create policy "own rewards update" on public.life_rewards for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own rewards delete" on public.life_rewards for delete to authenticated using (auth.uid() = user_id);

-- ===== Streak freezes =====
create table public.streak_freezes (
  user_id uuid not null,
  data date not null,
  streak_protegida integer not null,
  criado_em timestamptz not null default now(),
  primary key (user_id, data)
);
grant select on public.streak_freezes to authenticated;
grant all on public.streak_freezes to service_role;
alter table public.streak_freezes enable row level security;
create policy "own freezes select" on public.streak_freezes for select to authenticated using (auth.uid() = user_id);

-- ===== Comeback mode =====
create table public.comeback_cycles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  data_inicio date not null,
  concluido_em timestamptz,
  recompensado boolean not null default false,
  criado_em timestamptz not null default now()
);
create unique index comeback_one_active on public.comeback_cycles (user_id) where concluido_em is null;
grant select on public.comeback_cycles to authenticated;
grant all on public.comeback_cycles to service_role;
alter table public.comeback_cycles enable row level security;
create policy "own cycles select" on public.comeback_cycles for select to authenticated using (auth.uid() = user_id);

create table public.comeback_missions (
  id uuid primary key default gen_random_uuid(),
  cycle_id uuid not null references public.comeback_cycles(id) on delete cascade,
  user_id uuid not null,
  task_id uuid references public.tasks(id) on delete set null,
  titulo text not null,
  ordem integer not null default 0,
  concluida_em timestamptz
);
grant select on public.comeback_missions to authenticated;
grant update (titulo) on public.comeback_missions to authenticated;
grant all on public.comeback_missions to service_role;
alter table public.comeback_missions enable row level security;
create policy "own missions select" on public.comeback_missions for select to authenticated using (auth.uid() = user_id);
create policy "own generic missions update" on public.comeback_missions for update to authenticated
  using (auth.uid() = user_id and task_id is null and concluida_em is null) with check (auth.uid() = user_id);

-- ===== Daily chest =====
create table public.daily_chests (
  user_id uuid not null,
  data date not null,
  tipo text not null default 'moedas' check (tipo in ('moedas','xp')),
  moedas integer not null default 0,
  xp integer not null default 0,
  criado_em timestamptz not null default now(),
  primary key (user_id, data)
);
grant select on public.daily_chests to authenticated;
grant all on public.daily_chests to service_role;
alter table public.daily_chests enable row level security;
create policy "own chests select" on public.daily_chests for select to authenticated using (auth.uid() = user_id);

-- ===== Helpers =====
create or replace function public.coins_for(_d dificuldade) returns integer language sql immutable set search_path = public as $$
  select case _d when 'facil' then 2 when 'media' then 4 when 'dificil' then 7 else 12 end $$;

-- Atomic balance change + ledger row. Idempotent when _key is given (returns 0 if already applied).
create or replace function public.add_coins(_uid uuid, _delta integer, _tipo text, _motivo text, _ref_tipo text, _ref_id text, _key text)
returns integer language plpgsql security definer set search_path = public as $$
declare bal integer; ins integer;
begin
  if _delta = 0 then return 0; end if;
  select moedas into bal from public.profiles where id = _uid for update;
  if bal + _delta < 0 then raise exception 'insufficient coins'; end if;
  insert into public.coin_transactions (user_id, tipo, quantidade, saldo_apos, motivo, ref_tipo, ref_id, idem_key)
    values (_uid, _tipo, _delta, bal + _delta, _motivo, _ref_tipo, _ref_id, _key)
    on conflict (user_id, idem_key) do nothing;
  get diagnostics ins = row_count;
  if ins = 0 then return 0; end if;
  update public.profiles set moedas = bal + _delta where id = _uid;
  return _delta;
end $$;

-- Life rewards: auto-unlock
create or replace function public.life_rewards_before_write() returns trigger language plpgsql security definer set search_path = public as $$
declare lvl integer;
begin
  if tg_op = 'INSERT' then new.user_id := auth.uid(); new.resgatada_em := null; new.desbloqueada_em := null; end if;
  if tg_op = 'UPDATE' then new.desbloqueada_em := old.desbloqueada_em; new.resgatada_em := old.resgatada_em; end if;
  select nivel into lvl from public.profiles where id = new.user_id;
  if new.desbloqueada_em is null and coalesce(lvl, 1) >= new.nivel_necessario then new.desbloqueada_em := now(); end if;
  return new;
end $$;
create trigger life_rewards_before_write before insert or update on public.life_rewards for each row execute function public.life_rewards_before_write();

create or replace function public.profiles_unlock_rewards() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.nivel > old.nivel then
    update public.life_rewards set desbloqueada_em = now()
      where user_id = new.id and desbloqueada_em is null and nivel_necessario <= new.nivel;
  end if;
  return null;
end $$;
create trigger profiles_unlock_rewards after update of nivel on public.profiles for each row execute function public.profiles_unlock_rewards();

-- Allow the unlock trigger's UPDATE to set desbloqueada_em (before-trigger would otherwise reset it)
create or replace function public.life_rewards_before_write() returns trigger language plpgsql security definer set search_path = public as $$
declare lvl integer;
begin
  if tg_op = 'INSERT' then new.user_id := auth.uid(); new.resgatada_em := null; new.desbloqueada_em := null; end if;
  if tg_op = 'UPDATE' and current_setting('yrg.internal', true) is distinct from 'on' then
    new.desbloqueada_em := old.desbloqueada_em; new.resgatada_em := old.resgatada_em;
  end if;
  select nivel into lvl from public.profiles where id = new.user_id;
  if new.desbloqueada_em is null and coalesce(lvl, 1) >= new.nivel_necessario then new.desbloqueada_em := now(); end if;
  return new;
end $$;

create or replace function public.redeem_life_reward(_id uuid, _redeemed boolean default true) returns void
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); r public.life_rewards;
begin
  if uid is null then raise exception 'not authenticated'; end if;
  select * into r from public.life_rewards where id = _id and user_id = uid for update;
  if not found then raise exception 'reward not found'; end if;
  if r.desbloqueada_em is null then raise exception 'reward locked'; end if;
  perform set_config('yrg.internal', 'on', true);
  update public.life_rewards set resgatada_em = case when _redeemed then coalesce(resgatada_em, now()) else null end where id = _id;
  perform set_config('yrg.internal', 'off', true);
end $$;

-- ===== Shop RPCs =====
create or replace function public.buy_item(_item text) returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); it public.shop_items; bal integer;
begin
  if uid is null then raise exception 'not authenticated'; end if;
  select * into it from public.shop_items where id = _item and ativo;
  if not found then raise exception 'item not found'; end if;
  select moedas into bal from public.profiles where id = uid for update;
  if it.permanente and exists (select 1 from public.user_items where user_id = uid and item_id = _item) then
    raise exception 'already owned';
  end if;
  if bal < it.preco then raise exception 'insufficient coins'; end if;
  insert into public.user_items (user_id, item_id) values (uid, _item);
  perform public.add_coins(uid, -it.preco, 'compra', 'shop:' || _item, 'item', _item, 'buy:' || _item);
  return jsonb_build_object('item', _item, 'moedas', bal - it.preco);
end $$;

create or replace function public.equip_item(_item text, _on boolean) returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); it public.shop_items; eq jsonb;
begin
  if uid is null then raise exception 'not authenticated'; end if;
  select * into it from public.shop_items where id = _item;
  if not found then raise exception 'item not found'; end if;
  if not exists (select 1 from public.user_items where user_id = uid and item_id = _item) then raise exception 'not owned'; end if;
  if it.categoria = 'avatar' then
    if _on then update public.profiles set avatar = it.preview where id = uid; end if;
    return '{}'::jsonb;
  end if;
  select equipados into eq from public.profiles where id = uid for update;
  if _on then eq := jsonb_set(eq, array[it.categoria], to_jsonb(_item));
  elsif eq->>it.categoria = _item then eq := eq - it.categoria; end if;
  update public.profiles set equipados = eq where id = uid;
  return eq;
end $$;

-- ===== sync_streak with monthly freeze refill and freeze window =====
create or replace function public.sync_streak() returns jsonb language plpgsql security definer set search_path = public as $$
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
      nmiss := nmiss + 1; lastmiss := d;
      if p.streak_atual > 0 then broken := true; lost := p.streak_atual; end if;
      p.streak_atual := 0;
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
  update public.profiles set streak_atual = p.streak_atual, ultimo_dia_avaliado = today - 1,
    congelamentos = p.congelamentos, congelamentos_mes = p.congelamentos_mes,
    freeze_dia = p.freeze_dia, freeze_streak = p.freeze_streak where id = uid;
  return jsonb_build_object('broken', broken, 'lost', lost, 'today', today,
    'can_freeze', p.freeze_dia is not null, 'freezes', p.congelamentos);
end $$;

create or replace function public.use_streak_freeze() returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); p public.profiles; today date; ns integer;
begin
  if uid is null then raise exception 'not authenticated'; end if;
  perform public.sync_streak();
  select * into p from public.profiles where id = uid for update;
  today := public.local_today(p.fuso_horario);
  if p.freeze_dia is null or p.freeze_dia <> today - 1 or p.freeze_streak <= 0 then raise exception 'nothing to protect'; end if;
  if p.congelamentos <= 0 then raise exception 'no freezes'; end if;
  insert into public.streak_freezes (user_id, data, streak_protegida) values (uid, p.freeze_dia, p.freeze_streak);
  ns := p.freeze_streak + p.streak_atual;
  update public.profiles set streak_atual = ns, streak_recorde = greatest(streak_recorde, ns),
    congelamentos = congelamentos - 1, freeze_dia = null, freeze_streak = 0 where id = uid;
  return jsonb_build_object('streak', ns, 'freezes', p.congelamentos - 1, 'day', p.freeze_dia);
end $$;

-- ===== Comeback mode =====
create or replace function public.start_comeback() returns uuid language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); p public.profiles; cid uuid; n integer := 0; t record; i integer;
begin
  if uid is null then raise exception 'not authenticated'; end if;
  select * into p from public.profiles where id = uid for update;
  select id into cid from public.comeback_cycles where user_id = uid and concluido_em is null;
  if cid is not null then return cid; end if;
  if p.streak_atual > 0 then raise exception 'streak active'; end if;
  insert into public.comeback_cycles (user_id, data_inicio) values (uid, public.local_today(p.fuso_horario)) returning id into cid;
  for t in select id, titulo from public.tasks where user_id = uid and ativa and tipo_periodo = 'diaria' and dificuldade in ('facil','media')
           order by dificuldade, criado_em limit 3 loop
    insert into public.comeback_missions (cycle_id, user_id, task_id, titulo, ordem) values (cid, uid, t.id, t.titulo, n);
    n := n + 1;
  end loop;
  for i in n..2 loop
    insert into public.comeback_missions (cycle_id, user_id, titulo, ordem) values (cid, uid, 'comeback.default' || (i + 1), i);
  end loop;
  return cid;
end $$;

create or replace function public.complete_comeback_mission(_id uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); m public.comeback_missions; c public.comeback_cycles; left_n integer; r jsonb := '{}'::jsonb; done_cycle boolean := false;
begin
  if uid is null then raise exception 'not authenticated'; end if;
  select * into m from public.comeback_missions where id = _id and user_id = uid for update;
  if not found then raise exception 'mission not found'; end if;
  select * into c from public.comeback_cycles where id = m.cycle_id for update;
  if c.concluido_em is not null then raise exception 'cycle closed'; end if;
  if m.concluida_em is null then
    if m.task_id is not null and not exists (
      select 1 from public.task_completions where task_id = m.task_id and user_id = uid and data >= c.data_inicio) then
      raise exception 'task not completed';
    end if;
    update public.comeback_missions set concluida_em = now() where id = _id;
  end if;
  select count(*) into left_n from public.comeback_missions where cycle_id = c.id and concluida_em is null;
  if left_n = 0 and not c.recompensado then
    update public.comeback_cycles set recompensado = true, concluido_em = now() where id = c.id;
    r := public.apply_xp(uid, 30);
    perform public.add_coins(uid, 10, 'regresso', 'comeback', 'comeback', c.id::text, 'comeback:' || c.id);
    done_cycle := true;
  end if;
  return r || jsonb_build_object('cycle_done', done_cycle, 'left', left_n, 'xp', case when done_cycle then 30 else 0 end,
    'coins', case when done_cycle then 10 else 0 end);
end $$;

-- ===== Daily chest =====
create or replace function public.open_daily_chest() returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); p public.profiles; today date; ch public.daily_chests; r double precision; amt integer; ins integer;
begin
  if uid is null then raise exception 'not authenticated'; end if;
  select * into p from public.profiles where id = uid for update;
  today := public.local_today(p.fuso_horario);
  select * into ch from public.daily_chests where user_id = uid and data = today;
  if found then return jsonb_build_object('already', true, 'moedas', ch.moedas, 'xp', ch.xp, 'saldo', p.moedas); end if;
  if not exists (select 1 from public.daily_summaries where user_id = uid and data = today and cumprido) then
    raise exception 'chest locked';
  end if;
  r := random();
  amt := case when r < 0.50 then 5 when r < 0.80 then 10 when r < 0.95 then 20 else 50 end;
  insert into public.daily_chests (user_id, data, tipo, moedas) values (uid, today, 'moedas', amt) on conflict do nothing;
  get diagnostics ins = row_count;
  if ins = 0 then raise exception 'chest already opened'; end if;
  perform public.add_coins(uid, amt, 'bau', 'daily_chest', 'chest', today::text, 'chest:' || today);
  return jsonb_build_object('already', false, 'moedas', amt, 'xp', 0, 'saldo', p.moedas + amt);
end $$;

-- ===== toggle_task with coins =====
create or replace function public.toggle_task(_task_id uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid(); p public.profiles; t public.tasks; today date; existing public.task_completions;
  mult numeric; xp_delta integer := 0; pbonus integer := 0; due integer := 0; done integer := 0; s public.daily_summaries;
  bonus_delta integer := 0; old_level integer; new_level integer; completed boolean; met boolean;
  pstart date; cnt integer := 0; coin_delta integer := 0; bcoin_delta integer := 0;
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
    xp_delta := -existing.xp_ganho; pbonus := -existing.bonus_xp; coin_delta := -existing.moedas_ganhas; completed := false;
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
    coin_delta := public.coins_for(t.dificuldade);
    insert into public.task_completions (task_id, user_id, data, xp_ganho, bonus_xp, moedas_ganhas)
      values (_task_id, uid, today, xp_delta, pbonus, coin_delta);
    completed := true;
  end if;

  if t.tipo_periodo = 'diaria' then
    insert into public.daily_summaries (user_id, data) values (uid, today) on conflict do nothing;
    select * into s from public.daily_summaries where user_id = uid and data = today;
    due := public.tasks_due_count(uid, today, p.fuso_horario);
    select count(*) into done from public.task_completions c join public.tasks tt on tt.id = c.task_id
      where c.user_id = uid and c.data = today and tt.ativa and tt.tipo_periodo = 'diaria';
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
    'coins', coin_delta, 'bonus_coins', bcoin_delta, 'cumprido', coalesce(met, false));
end $$;

-- ===== Function permissions =====
revoke execute on function public.add_coins(uuid, integer, text, text, text, text, text) from public, anon, authenticated;
revoke execute on function public.life_rewards_before_write() from public, anon, authenticated;
revoke execute on function public.profiles_unlock_rewards() from public, anon, authenticated;
revoke execute on function public.redeem_life_reward(uuid, boolean) from public, anon;
revoke execute on function public.buy_item(text) from public, anon;
revoke execute on function public.equip_item(text, boolean) from public, anon;
revoke execute on function public.sync_streak() from public, anon;
revoke execute on function public.use_streak_freeze() from public, anon;
revoke execute on function public.start_comeback() from public, anon;
revoke execute on function public.complete_comeback_mission(uuid) from public, anon;
revoke execute on function public.open_daily_chest() from public, anon;
revoke execute on function public.toggle_task(uuid) from public, anon;
grant execute on function public.redeem_life_reward(uuid, boolean) to authenticated;
grant execute on function public.buy_item(text) to authenticated;
grant execute on function public.equip_item(text, boolean) to authenticated;
grant execute on function public.sync_streak() to authenticated;
grant execute on function public.use_streak_freeze() to authenticated;
grant execute on function public.start_comeback() to authenticated;
grant execute on function public.complete_comeback_mission(uuid) to authenticated;
grant execute on function public.open_daily_chest() to authenticated;
grant execute on function public.toggle_task(uuid) to authenticated;
