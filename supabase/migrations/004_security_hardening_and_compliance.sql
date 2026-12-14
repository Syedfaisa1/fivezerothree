-- Migration 004: Security Hardening, Search Path Pinning, Closed-Month Protection, and Compliance RPCs
-- Safe to run in Supabase SQL Editor after 001, 002, 003.

-- 1. Pin search_path on all SECURITY DEFINER helper functions to prevent search_path hijacking
alter function public.is_room_member(uuid) set search_path = public;
alter function public.is_room_admin(uuid) set search_path = public;
alter function public.my_member_id(uuid) set search_path = public;
alter function public.create_room_with_members(text, text, text, jsonb, jsonb, jsonb) set search_path = public;
alter function public.join_room_by_code(text, text, text) set search_path = public;
alter function public.regenerate_member_claim(uuid) set search_path = public;
alter function public.preview_claim_token(text) set search_path = public;
alter function public.claim_member_by_token(text, text) set search_path = public;

-- 2. Prevent non-admin privilege escalation on public.members
--    A regular member may update their own display name or UPI ID, but NEVER role, room_id, user_id, or claim_token.
create or replace function public.guard_member_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if current_setting('app.trusted_member_rpc', true) = '1' then
    return new;
  end if;

  if not public.is_room_admin(old.room_id) then
    if new.role is distinct from old.role then
      raise exception 'Only room admin can change member roles';
    end if;
    if new.room_id is distinct from old.room_id then
      raise exception 'Cannot move member to another room';
    end if;
    if new.user_id is distinct from old.user_id then
      raise exception 'Cannot reassign member user_id';
    end if;
    if new.claim_token is distinct from old.claim_token then
      raise exception 'Only room admin can manage QR claim tokens';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_guard_member_update on public.members;
create trigger trg_guard_member_update
  before update on public.members
  for each row
  execute function public.guard_member_update();

drop policy if exists "members_update_self_or_admin" on public.members;
create policy "members_update_self_or_admin" on public.members
  for update
  using (user_id = auth.uid() or public.is_room_admin(room_id))
  with check (user_id = auth.uid() or public.is_room_admin(room_id));

-- 3. Guard rooms.created_by and invite_code tampering
create or replace function public.guard_room_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.created_by is distinct from old.created_by then
    raise exception 'Cannot change room creator';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_room_update on public.rooms;
create trigger trg_guard_room_update
  before update on public.rooms
  for each row
  execute function public.guard_room_update();

drop policy if exists "rooms_update_member" on public.rooms;
create policy "rooms_update_member" on public.rooms
  for update
  using (public.is_room_member(id))
  with check (public.is_room_member(id));

-- 4. Tighten expenses update policy with explicit WITH CHECK
drop policy if exists "expenses_update_creator_or_admin" on public.expenses;
create policy "expenses_update_creator_or_admin" on public.expenses
  for update
  using (
    public.is_room_member(room_id)
    and exists (
      select 1 from public.months m where m.id = month_id and m.status = 'Open'
    )
    and (
      created_by = public.my_member_id(room_id)
      or public.is_room_admin(room_id)
    )
  )
  with check (
    public.is_room_member(room_id)
    and exists (
      select 1 from public.months m where m.id = month_id and m.status = 'Open'
    )
  );

-- 5. Lock meal_entries and payments writes to Open months (reads remain open for all months)
drop policy if exists "meals_rw_room" on public.meal_entries;
create policy "meals_select_room" on public.meal_entries
  for select using (public.is_room_member(room_id));
create policy "meals_insert_open_month" on public.meal_entries
  for insert with check (
    public.is_room_member(room_id)
    and exists (
      select 1 from public.months m where m.id = month_id and m.status = 'Open'
    )
  );
create policy "meals_update_open_month" on public.meal_entries
  for update
  using (
    public.is_room_member(room_id)
    and exists (
      select 1 from public.months m where m.id = month_id and m.status = 'Open'
    )
  )
  with check (
    public.is_room_member(room_id)
    and exists (
      select 1 from public.months m where m.id = month_id and m.status = 'Open'
    )
  );

drop policy if exists "payments_rw_room" on public.payments;
create policy "payments_select_room" on public.payments
  for select using (public.is_room_member(room_id));
create policy "payments_insert_open_month" on public.payments
  for insert with check (
    public.is_room_member(room_id)
    and exists (
      select 1 from public.months m where m.id = month_id and m.status = 'Open'
    )
  );
create policy "payments_update_open_month" on public.payments
  for update
  using (
    public.is_room_member(room_id)
    and exists (
      select 1 from public.months m where m.id = month_id and m.status = 'Open'
    )
  )
  with check (
    public.is_room_member(room_id)
    and exists (
      select 1 from public.months m where m.id = month_id and m.status = 'Open'
    )
  );

-- 6. Harden join_room_by_code: require non-empty name & do not hijack QR-protected profiles
create or replace function public.join_room_by_code(
  p_invite_code text,
  p_member_name text,
  p_upi_id text default ''
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room_id uuid;
  v_existing_id uuid;
  v_count integer;
  v_clean_name text := trim(coalesce(p_member_name, ''));
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if length(v_clean_name) < 1 then
    raise exception 'Display name is required';
  end if;

  select id into v_room_id
  from public.rooms
  where upper(invite_code) = upper(trim(coalesce(p_invite_code, '')))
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

  -- Only claim an unclaimed slot if it has NO QR claim_token (legacy slots);
  -- QR-protected profiles must be claimed via claim_member_by_token.
  select id into v_existing_id
  from public.members
  where room_id = v_room_id
    and user_id is null
    and claim_token is null
    and lower(trim(name)) = lower(v_clean_name)
  limit 1;

  if v_existing_id is not null then
    perform set_config('app.trusted_member_rpc', '1', true);
    update public.members
    set user_id = v_uid,
        upi_id = case when trim(coalesce(p_upi_id, '')) <> '' then trim(p_upi_id) else upi_id end
    where id = v_existing_id;
    return v_room_id;
  end if;

  select count(*) into v_count from public.members where room_id = v_room_id;

  insert into public.members (room_id, user_id, name, color, upi_id, role)
  values (
    v_room_id,
    v_uid,
    v_clean_name,
    (array['#FF6B35','#635BFF','#15803D','#BE185D','#0284C7','#B45309'])[1 + (v_count % 6)],
    trim(coalesce(p_upi_id, '')),
    'member'
  );

  return v_room_id;
end;
$$;

-- Ensure claim_member_by_token sets app.trusted_member_rpc so guard_member_update allows claiming
create or replace function public.claim_member_by_token(
  p_claim_token text,
  p_member_name text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_member record;
  v_already uuid;
  v_final_name text;
begin
  if v_uid is null then
    raise exception 'Please sign in first';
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

  v_final_name := coalesce(nullif(trim(p_member_name), ''), v_member.name);

  perform set_config('app.trusted_member_rpc', '1', true);

  update public.members
  set user_id = v_uid,
      name = v_final_name,
      claim_token = null
  where id = v_member.id;

  insert into public.activity_log (room_id, actor_member_id, action)
  values (v_member.room_id, v_member.id, v_final_name || ' joined via QR invite');

  return v_member.room_id;
end;
$$;

-- 7. Compliance RPC: Self-service account deletion (unlinks shared history, deletes empty owned rooms & auth user)
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_uid uuid := auth.uid();
  v_room record;
  v_other_claimed integer;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  perform set_config('app.trusted_member_rpc', '1', true);

  -- Unlink user_id from any member profiles so shared flat expense history remains intact for roommates
  update public.members
  set user_id = null,
      upi_id = ''
  where user_id = v_uid;

  -- Delete any rooms created by this user that have zero remaining claimed members
  for v_room in
    select id from public.rooms where created_by = v_uid
  loop
    select count(*) into v_other_claimed
    from public.members
    where room_id = v_room.id and user_id is not null;

    if v_other_claimed = 0 then
      delete from public.rooms where id = v_room.id;
    else
      update public.rooms set created_by = null where id = v_room.id;
    end if;
  end loop;

  -- Remove the auth user record
  delete from auth.users where id = v_uid;
end;
$$;

grant execute on function public.delete_my_account() to authenticated;

notify pgrst, 'reload schema';
