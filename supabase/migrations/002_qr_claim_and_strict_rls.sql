-- Incremental migration 002: Secure Single-Use QR Claim Tokens + Strict Member RLS
-- Safe to run in Supabase SQL Editor after 001_init.sql

alter table public.members
  add column if not exists claim_token text unique;

-- Backfill tokens only for currently unclaimed profiles
update public.members
set claim_token = replace(gen_random_uuid()::text, '-', '')
where user_id is null and claim_token is null;

-- Helper: get current authenticated user's member.id in a room
create or replace function public.my_member_id(target_room uuid)
returns uuid
language sql
stable
security definer
as $$
  select id from public.members
  where room_id = target_room and user_id = auth.uid()
  limit 1;
$$;

-- Update create_room_with_members so unclaimed roommates automatically get a random claim_token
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
    insert into public.members (room_id, user_id, name, color, upi_id, role, claim_token)
    values (
      v_room_id,
      case when v_idx = 0 then v_uid else null end,
      trim(v_item->>'name'),
      coalesce(v_item->>'color', '#FF6B35'),
      coalesce(v_item->>'upiId', ''),
      case when v_idx = 0 then 'admin' else 'member' end,
      case when v_idx = 0 then null else replace(gen_random_uuid()::text, '-', '') end
    );
    v_idx := v_idx + 1;
  end loop;

  return v_room_id;
end;
$$;

-- RPC: Claim a specific roommate profile via single-use QR token
create or replace function public.claim_member_by_token(p_claim_token text)
returns uuid
language plpgsql
security definer
as $$
declare
  v_uid uuid := auth.uid();
  v_member record;
  v_already uuid;
begin
  if v_uid is null then
    raise exception 'Please sign in with Google first';
  end if;

  select * into v_member
  from public.members
  where claim_token = trim(p_claim_token)
  limit 1;

  if v_member is null then
    raise exception 'Invalid or expired QR invite token';
  end if;

  if v_member.user_id is not null then
    raise exception 'This roommate profile is already claimed';
  end if;

  select id into v_already
  from public.members
  where room_id = v_member.room_id and user_id = v_uid
  limit 1;

  if v_already is not null then
    return v_member.room_id;
  end if;

  update public.members
  set user_id = v_uid,
      claim_token = null
  where id = v_member.id;

  insert into public.activity_log (room_id, actor_member_id, action)
  values (v_member.room_id, v_member.id, v_member.name || ' joined via QR invite');

  return v_member.room_id;
end;
$$;

-- RPC: Admin revokes existing access & generates a fresh QR claim token
create or replace function public.regenerate_member_claim(p_member_id uuid)
returns text
language plpgsql
security definer
as $$
declare
  v_member record;
  v_new_token text;
begin
  select * into v_member from public.members where id = p_member_id limit 1;
  if v_member is null then
    raise exception 'Member not found';
  end if;

  if not public.is_room_admin(v_member.room_id) then
    raise exception 'Only the room admin can manage QR access';
  end if;

  if v_member.role = 'admin' then
    raise exception 'Cannot revoke the admin profile';
  end if;

  v_new_token := replace(gen_random_uuid()::text, '-', '');

  update public.members
  set user_id = null,
      claim_token = v_new_token
  where id = p_member_id;

  return v_new_token;
end;
$$;

-- Tighten RLS: only expense creator or admin can edit/soft-delete an expense
drop policy if exists "expenses_update_open_month" on public.expenses;
create policy "expenses_update_creator_or_admin" on public.expenses
  for update using (
    public.is_room_member(room_id)
    and exists (
      select 1 from public.months m where m.id = month_id and m.status = 'Open'
    )
    and (
      created_by = public.my_member_id(room_id)
      or public.is_room_admin(room_id)
    )
  );

-- Tighten RLS: only admin can add/remove members directly
drop policy if exists "members_insert_room" on public.members;
create policy "members_insert_admin" on public.members
  for insert with check (public.is_room_admin(room_id));

drop policy if exists "members_update_room" on public.members;
create policy "members_update_self_or_admin" on public.members
  for update using (
    user_id = auth.uid() or public.is_room_admin(room_id)
  );

notify pgrst, 'reload schema';
