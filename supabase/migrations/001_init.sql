-- RoomSplit PostgreSQL Schema, RLS Policies, Realtime, and Room RPCs
-- Money values are stored as integer paise (1 INR = 100 paise).

create extension if not exists "pgcrypto";

-- 1. ROOMS
create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  invite_code text not null unique,
  currency text not null default 'INR',
  default_split text not null default 'equal',
  language text not null default 'en',
  weekly_menu jsonb not null default '{}'::jsonb,
  categories jsonb not null default '[]'::jsonb,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

-- 2. MEMBERS
create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  user_id uuid references auth.users(id),
  name text not null,
  color text not null,
  upi_id text not null default '',
  role text not null check (role in ('admin', 'member')) default 'member',
  created_at timestamptz not null default now()
);

-- 3. MONTHS
create table if not exists public.months (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  month_key text not null,
  status text not null check (status in ('Open', 'Closed')) default 'Open',
  closed_at timestamptz,
  unique (room_id, month_key)
);

-- 4. EXPENSES (paise integer, soft delete, edit history)
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  month_id uuid not null references public.months(id) on delete cascade,
  category text not null,
  title text not null,
  amount_paise integer not null check (amount_paise > 0),
  expense_date date not null default current_date,
  paid_by uuid not null references public.members(id),
  split_rule text not null check (split_rule in ('equal', 'selected', 'meals', 'single')),
  included_members uuid[] not null default '{}',
  single_member uuid references public.members(id),
  note text,
  history jsonb not null default '[]'::jsonb,
  created_by uuid references public.members(id),
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. MEAL STATE PER MONTH (member counts + guest meals)
create table if not exists public.meal_entries (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  month_id uuid not null references public.months(id) on delete cascade,
  member_counts jsonb not null default '{}'::jsonb,
  guest_meals jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  unique (room_id, month_id)
);

-- 6. PAYMENTS (settlement transfer status per month)
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  month_id uuid not null references public.months(id) on delete cascade,
  transfer_key text not null,
  from_member uuid not null references public.members(id),
  to_member uuid not null references public.members(id),
  amount_paise integer not null check (amount_paise > 0),
  status text not null check (status in ('Pending', 'Paid')) default 'Pending',
  paid_at timestamptz,
  unique (room_id, month_id, transfer_key)
);

-- 7. ACTIVITY LOG
create table if not exists public.activity_log (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  actor_member_id uuid references public.members(id),
  action text not null,
  created_at timestamptz not null default now()
);

-- HELPER FUNCTIONS FOR RLS
create or replace function public.is_room_member(target_room uuid)
returns boolean
language sql
stable
security definer
as $$
  select exists (
    select 1 from public.members
    where room_id = target_room and user_id = auth.uid()
  );
$$;

create or replace function public.is_room_admin(target_room uuid)
returns boolean
language sql
stable
security definer
as $$
  select exists (
    select 1 from public.members
    where room_id = target_room and user_id = auth.uid() and role = 'admin'
  );
$$;

-- RPC: Create room + initial members atomically
create or replace function public.create_room_with_members(
  p_room_name text,
  p_invite_code text,
  p_month_key text,
  p_members jsonb,
  p_categories jsonb,
  p_weekly_menu jsonb
)
returns uuid
language plpgsql
security definer
as $$
declare
  v_uid uuid := auth.uid();
  v_room_id uuid;
  v_item jsonb;
  v_idx integer := 0;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  insert into public.rooms (name, invite_code, categories, weekly_menu, created_by)
  values (trim(p_room_name), upper(trim(p_invite_code)), p_categories, p_weekly_menu, v_uid)
  returning id into v_room_id;

  insert into public.months (room_id, month_key, status)
  values (v_room_id, p_month_key, 'Open');

  for v_item in select * from jsonb_array_elements(p_members)
  loop
    insert into public.members (room_id, user_id, name, color, upi_id, role)
    values (
      v_room_id,
      case when v_idx = 0 then v_uid else null end,
      trim(v_item->>'name'),
      coalesce(v_item->>'color', '#0F766E'),
      coalesce(v_item->>'upiId', ''),
      case when v_idx = 0 then 'admin' else 'member' end
    );
    v_idx := v_idx + 1;
  end loop;

  return v_room_id;
end;
$$;

-- RPC: Join existing room by invite code
create or replace function public.join_room_by_code(
  p_invite_code text,
  p_member_name text,
  p_upi_id text default ''
)
returns uuid
language plpgsql
security definer
as $$
declare
  v_uid uuid := auth.uid();
  v_room_id uuid;
  v_existing_id uuid;
  v_count integer;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select id into v_room_id
  from public.rooms
  where upper(invite_code) = upper(trim(p_invite_code))
  limit 1;

  if v_room_id is null then
    raise exception 'Invalid invite code';
  end if;

  -- Already a member?
  select id into v_existing_id
  from public.members
  where room_id = v_room_id and user_id = v_uid
  limit 1;
  if v_existing_id is not null then
    return v_room_id;
  end if;

  -- Claim pre-added roommate slot matching name if unclaimed
  select id into v_existing_id
  from public.members
  where room_id = v_room_id
    and user_id is null
    and lower(trim(name)) = lower(trim(p_member_name))
  limit 1;

  if v_existing_id is not null then
    update public.members
    set user_id = v_uid,
        upi_id = case when trim(p_upi_id) <> '' then trim(p_upi_id) else upi_id end
    where id = v_existing_id;
    return v_room_id;
  end if;

  select count(*) into v_count from public.members where room_id = v_room_id;

  insert into public.members (room_id, user_id, name, color, upi_id, role)
  values (
    v_room_id,
    v_uid,
    trim(p_member_name),
    (array['#0F766E','#4F46E5','#B45309','#BE185D','#0369A1','#15803D'])[1 + (v_count % 6)],
    trim(coalesce(p_upi_id, '')),
    'member'
  );

  return v_room_id;
end;
$$;

-- ENABLE ROW LEVEL SECURITY
alter table public.rooms enable row level security;
alter table public.members enable row level security;
alter table public.months enable row level security;
alter table public.expenses enable row level security;
alter table public.meal_entries enable row level security;
alter table public.payments enable row level security;
alter table public.activity_log enable row level security;

create policy "rooms_select_member" on public.rooms
  for select using (public.is_room_member(id) or created_by = auth.uid());
create policy "rooms_update_member" on public.rooms
  for update using (public.is_room_member(id));

create policy "members_select_room" on public.members
  for select using (public.is_room_member(room_id));
create policy "members_insert_room" on public.members
  for insert with check (public.is_room_member(room_id));
create policy "members_update_room" on public.members
  for update using (public.is_room_member(room_id));
create policy "members_delete_admin" on public.members
  for delete using (public.is_room_admin(room_id));

create policy "months_select_room" on public.months
  for select using (public.is_room_member(room_id));
create policy "months_insert_room" on public.months
  for insert with check (public.is_room_member(room_id));
create policy "months_update_admin" on public.months
  for update using (public.is_room_admin(room_id));

create policy "expenses_select_room" on public.expenses
  for select using (public.is_room_member(room_id));
create policy "expenses_insert_open_month" on public.expenses
  for insert with check (
    public.is_room_member(room_id)
    and exists (
      select 1 from public.months m where m.id = month_id and m.status = 'Open'
    )
  );
create policy "expenses_update_open_month" on public.expenses
  for update using (
    public.is_room_member(room_id)
    and exists (
      select 1 from public.months m where m.id = month_id and m.status = 'Open'
    )
  );

create policy "meals_rw_room" on public.meal_entries
  for all using (public.is_room_member(room_id));
create policy "payments_rw_room" on public.payments
  for all using (public.is_room_member(room_id));
create policy "activity_rw_room" on public.activity_log
  for all using (public.is_room_member(room_id));

-- Enable Realtime across tables (ignore if already added)
do $$
begin
  alter publication supabase_realtime add table public.rooms;
  alter publication supabase_realtime add table public.members;
  alter publication supabase_realtime add table public.months;
  alter publication supabase_realtime add table public.expenses;
  alter publication supabase_realtime add table public.meal_entries;
  alter publication supabase_realtime add table public.payments;
  alter publication supabase_realtime add table public.activity_log;
exception when duplicate_object then null;
end $$;
