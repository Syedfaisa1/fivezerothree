-- Migration 005: Hide raw user_id and non-admin claim_token from API responses
-- Safe to run in Supabase SQL Editor after 004_security_hardening_and_compliance.sql.

create or replace function public.get_room_members_safe(p_room_id uuid)
returns table (
  id uuid,
  name text,
  color text,
  upi_id text,
  role text,
  claimed boolean,
  is_self boolean,
  claim_token text
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_is_admin boolean;
begin
  if auth.uid() is null or not public.is_room_member(p_room_id) then
    raise exception 'Access denied';
  end if;

  v_is_admin := public.is_room_admin(p_room_id);

  return query
  select
    m.id,
    m.name,
    m.color,
    m.upi_id,
    m.role,
    (m.user_id is not null) as claimed,
    (m.user_id = auth.uid()) as is_self,
    case when v_is_admin then m.claim_token else null end as claim_token
  from public.members m
  where m.room_id = p_room_id
  order by m.created_at asc;
end;
$$;

grant execute on function public.get_room_members_safe(uuid) to authenticated;

notify pgrst, 'reload schema';
