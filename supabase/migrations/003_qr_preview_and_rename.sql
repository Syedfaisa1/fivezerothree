-- Incremental migration 003: QR invite preview (room + parent-set member name) & rename-on-claim
-- Safe to run in Supabase SQL Editor after 002_qr_claim_and_strict_rls.sql

-- 1. Public-safe preview for a pending single-use QR claim token (returns only room name & target member name)
create or replace function public.preview_claim_token(p_claim_token text)
returns jsonb
language plpgsql
stable
security definer
as $$
declare
  v_row record;
begin
  select m.name as member_name, m.user_id, r.name as room_name
  into v_row
  from public.members m
  join public.rooms r on r.id = m.room_id
  where m.claim_token = trim(p_claim_token)
  limit 1;

  if v_row is null then
    return jsonb_build_object('valid', false);
  end if;

  return jsonb_build_object(
    'valid', true,
    'roomName', v_row.room_name,
    'memberName', v_row.member_name,
    'claimed', (v_row.user_id is not null)
  );
end;
$$;

grant execute on function public.preview_claim_token(text) to anon, authenticated;

-- 2. Replace claim_member_by_token so the joining roommate can optionally rename themselves during claim
drop function if exists public.claim_member_by_token(text);

create or replace function public.claim_member_by_token(
  p_claim_token text,
  p_member_name text default null
)
returns uuid
language plpgsql
security definer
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

grant execute on function public.claim_member_by_token(text, text) to authenticated;

notify pgrst, 'reload schema';
