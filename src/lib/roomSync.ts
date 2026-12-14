import {
  createEmptyWeeklyMenu,
  DEFAULT_CATEGORIES,
  generateInviteCode,
  getCurrentMonthKey,
  MEMBER_PALETTE,
} from '../data/defaults';
import {
  ActivityItem,
  CategoryMeta,
  CurrencyCode,
  Expense,
  GuestMeal,
  LanguageCode,
  Member,
  MemberId,
  RoomSplitState,
  SettlementTransfer,
  SplitType,
  WeeklyMenu,
} from '../types';
import { supabase } from './supabase';

export async function findMyRoomId(userId: string): Promise<string | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('members')
    .select('room_id')
    .eq('user_id', userId)
    .order('created_at', { ascending: true })
    .limit(1);

  if (error || !data || data.length === 0) return null;
  return data[0].room_id as string;
}

export async function createRoomInSupabase(
  roomName: string,
  members: Member[]
): Promise<{ roomId?: string; error?: string }> {
  if (!supabase) return { error: 'Supabase not configured' };
  const inviteCode = generateInviteCode(roomName);
  const monthKey = getCurrentMonthKey();

  const { data, error } = await supabase.rpc('create_room_with_members', {
    p_room_name: roomName,
    p_invite_code: inviteCode,
    p_month_key: monthKey,
    p_members: members.map((m) => ({
      name: m.name,
      color: m.color,
      upiId: m.upiId,
    })),
    p_categories: DEFAULT_CATEGORIES,
    p_weekly_menu: createEmptyWeeklyMenu(),
  });

  if (error) return { error: error.message };
  return { roomId: data as string };
}

export async function joinRoomInSupabase(
  inviteCode: string,
  memberName: string,
  upiId = ''
): Promise<{ roomId?: string; error?: string }> {
  if (!supabase) return { error: 'Supabase not configured' };

  const { data, error } = await supabase.rpc('join_room_by_code', {
    p_invite_code: inviteCode,
    p_member_name: memberName,
    p_upi_id: upiId,
  });

  if (error) return { error: error.message };
  return { roomId: data as string };
}

export interface ClaimPreview {
  valid: boolean;
  roomName?: string;
  memberName?: string;
  claimed?: boolean;
}

export async function previewClaimTokenInSupabase(
  claimToken: string
): Promise<ClaimPreview> {
  if (!supabase || !claimToken.trim()) return { valid: false };

  const { data, error } = await supabase.rpc('preview_claim_token', {
    p_claim_token: claimToken.trim(),
  });

  if (error || !data || typeof data !== 'object') {
    return { valid: false };
  }

  const parsed = data as Record<string, unknown>;
  return {
    valid: Boolean(parsed.valid),
    roomName: typeof parsed.roomName === 'string' ? parsed.roomName : undefined,
    memberName: typeof parsed.memberName === 'string' ? parsed.memberName : undefined,
    claimed: Boolean(parsed.claimed),
  };
}

export async function claimMemberByTokenInSupabase(
  claimToken: string,
  memberName?: string
): Promise<{ roomId?: string; error?: string }> {
  if (!supabase) return { error: 'Supabase not configured' };

  const trimmedName = memberName?.trim() || null;
  const { data, error } = await supabase.rpc('claim_member_by_token', {
    p_claim_token: claimToken.trim(),
    ...(trimmedName ? { p_member_name: trimmedName } : {}),
  });

  if (error) {
    // Fallback if Supabase still has the 1-arg claim_member_by_token from migration 002
    if (trimmedName && error.message.includes('claim_member_by_token')) {
      const retry = await supabase.rpc('claim_member_by_token', {
        p_claim_token: claimToken.trim(),
      });
      if (retry.error) return { error: retry.error.message };
      const roomId = retry.data as string;
      const { data: userData } = await supabase.auth.getUser();
      if (userData.user?.id) {
        await supabase
          .from('members')
          .update({ name: trimmedName })
          .eq('room_id', roomId)
          .eq('user_id', userData.user.id);
      }
      return { roomId };
    }
    return { error: error.message };
  }

  return { roomId: data as string };
}

export async function regenerateMemberClaimInSupabase(
  memberId: string
): Promise<{ token?: string; error?: string }> {
  if (!supabase) return { error: 'Supabase not configured' };

  const { data, error } = await supabase.rpc('regenerate_member_claim', {
    p_member_id: memberId,
  });

  if (error) return { error: error.message };
  return { token: data as string };
}

export async function ensureMonthId(roomId: string, monthKey: string): Promise<string | null> {
  if (!supabase) return null;
  const { data: existing } = await supabase
    .from('months')
    .select('id')
    .eq('room_id', roomId)
    .eq('month_key', monthKey)
    .limit(1);

  if (existing && existing.length > 0) return existing[0].id as string;

  const { data: created, error } = await supabase
    .from('months')
    .insert({ room_id: roomId, month_key: monthKey, status: 'Open' })
    .select('id')
    .single();

  if (error || !created) return null;
  return created.id as string;
}

export async function fetchRoomStateFromSupabase(
  roomId: string,
  currentUserId: string,
  prevTheme: RoomSplitState['settings']['theme'] = 'light',
  activeMonth?: string
): Promise<RoomSplitState | null> {
  if (!supabase) return null;

  const [roomRes, safeMembersRes, monthsRes, expRes, mealsRes, payRes, actRes] =
    await Promise.all([
      supabase
        .from('rooms')
        .select('id, name, invite_code, currency, default_split, language, categories, weekly_menu')
        .eq('id', roomId)
        .single(),
      supabase.rpc('get_room_members_safe', { p_room_id: roomId }),
      supabase.from('months').select('id, month_key, status').eq('room_id', roomId),
      supabase
        .from('expenses')
        .select(
          'id, title, amount_paise, category, expense_date, paid_by, split_rule, included_members, single_member, note, created_by, deleted_at, history'
        )
        .eq('room_id', roomId)
        .is('deleted_at', null)
        .order('expense_date', { ascending: false }),
      supabase.from('meal_entries').select('month_id, member_counts, guest_meals').eq('room_id', roomId),
      supabase.from('payments').select('month_id, transfer_key, status').eq('room_id', roomId),
      supabase
        .from('activity_log')
        .select('id, created_at, actor_member_id, action')
        .eq('room_id', roomId)
        .order('created_at', { ascending: false })
        .limit(20),
    ]);

  if (roomRes.error || !roomRes.data) return null;

  // Fallback to explicit columns if migration 005 has not been run yet
  let rawMembers: Array<Record<string, unknown>> = [];
  let usedSafeRpc = false;
  if (!safeMembersRes.error && Array.isArray(safeMembersRes.data)) {
    rawMembers = safeMembersRes.data as Array<Record<string, unknown>>;
    usedSafeRpc = true;
  } else {
    const fallbackRes = await supabase
      .from('members')
      .select('id, name, color, upi_id, role, user_id, claim_token')
      .eq('room_id', roomId)
      .order('created_at', { ascending: true });
    rawMembers = (fallbackRes.data || []) as Array<Record<string, unknown>>;
  }

  const r = roomRes.data;
  const members: Member[] = rawMembers.map((row, idx) => ({
    id: row.id as string,
    name: row.name as string,
    initial: (row.name as string).charAt(0).toUpperCase(),
    color: (row.color as string) || MEMBER_PALETTE[idx % MEMBER_PALETTE.length],
    badgeTextColor: '#FFFFFF',
    upiId: (row.upi_id as string) || '',
    role: (row.role as 'admin' | 'member') || 'member',
    claimed: usedSafeRpc ? Boolean(row.claimed) : Boolean(row.user_id),
    claimToken: (row.claim_token as string) || null,
  }));

  const myMember = usedSafeRpc
    ? rawMembers.find((m) => Boolean(m.is_self))
    : rawMembers.find((m) => m.user_id === currentUserId);
  const monthRows = monthsRes.data || [];
  const monthIdToKey: Record<string, string> = {};
  const closedMonths: string[] = [];

  for (const m of monthRows) {
    monthIdToKey[m.id as string] = m.month_key as string;
    if (m.status === 'Closed') closedMonths.push(m.month_key as string);
  }

  const expenses: Expense[] = (expRes.data || []).map((row) => ({
    id: row.id as string,
    title: row.title as string,
    amountPaise: row.amount_paise as number,
    category: row.category as string,
    date: row.expense_date as string,
    paidBy: row.paid_by as string,
    splitType: row.split_rule as SplitType,
    includedMembers: (row.included_members as string[]) || [],
    singleMember: (row.single_member as string) || undefined,
    note: (row.note as string) || undefined,
    createdBy: (row.created_by as string) || members[0]?.id || '',
    deletedAt: (row.deleted_at as string) || null,
    history: Array.isArray(row.history) ? row.history : [],
  }));

  const mealCountsByMonth: Record<string, Record<MemberId, number>> = {};
  const guestMealsByMonth: Record<string, GuestMeal[]> = {};
  for (const row of mealsRes.data || []) {
    const mk = monthIdToKey[row.month_id as string];
    if (!mk) continue;
    mealCountsByMonth[mk] = (row.member_counts as Record<MemberId, number>) || {};
    guestMealsByMonth[mk] = Array.isArray(row.guest_meals) ? row.guest_meals : [];
  }

  const paidTransfersByMonth: Record<string, string[]> = {};
  for (const row of payRes.data || []) {
    const mk = monthIdToKey[row.month_id as string];
    if (!mk || row.status !== 'Paid') continue;
    if (!paidTransfersByMonth[mk]) paidTransfersByMonth[mk] = [];
    paidTransfersByMonth[mk].push(row.transfer_key as string);
  }

  const activityLog: ActivityItem[] = (actRes.data || []).map((row) => ({
    id: row.id as string,
    at: row.created_at as string,
    actor: (row.actor_member_id as string) || members[0]?.id || '',
    text: row.action as string,
  }));

  const categories: CategoryMeta[] =
    Array.isArray(r.categories) && r.categories.length > 0
      ? (r.categories as CategoryMeta[])
      : DEFAULT_CATEGORIES;

  const weeklyMenu: WeeklyMenu =
    r.weekly_menu && Object.keys(r.weekly_menu).length === 7
      ? (r.weekly_menu as WeeklyMenu)
      : createEmptyWeeklyMenu();

  return {
    isOnboarded: true,
    room: {
      id: r.id as string,
      name: r.name as string,
      inviteCode: r.invite_code as string,
    },
    members,
    activeMemberId: (myMember?.id as string) || members[0]?.id || '',
    month: activeMonth || getCurrentMonthKey(),
    closedMonths,
    categories,
    expenses,
    mealCountsByMonth,
    guestMealsByMonth,
    weeklyMenu,
    paidTransfersByMonth,
    activityLog,
    settings: {
      currency: (r.currency as CurrencyCode) || 'INR',
      theme: prevTheme,
      language: (r.language as LanguageCode) || 'en',
      defaultSplit: (r.default_split as SplitType) || 'equal',
      recurring: [],
    },
  };
}

export async function upsertExpenseInSupabase(
  roomId: string,
  expense: Expense,
  isNew: boolean
): Promise<{ error?: string }> {
  if (!supabase) return {};
  const monthKey = expense.date.slice(0, 7);
  const monthId = await ensureMonthId(roomId, monthKey);
  if (!monthId) return { error: 'Could not resolve month record' };

  const payload = {
    room_id: roomId,
    month_id: monthId,
    category: expense.category,
    title: expense.title,
    amount_paise: expense.amountPaise,
    expense_date: expense.date,
    paid_by: expense.paidBy,
    split_rule: expense.splitType,
    included_members: expense.includedMembers || [],
    single_member: expense.singleMember || null,
    note: expense.note || null,
    history: expense.history || [],
    created_by: expense.createdBy || null,
  };

  const { error } = isNew
    ? await supabase.from('expenses').insert({ id: expense.id, ...payload })
    : await supabase.from('expenses').update(payload).eq('id', expense.id);

  return error ? { error: error.message } : {};
}

export async function softDeleteExpenseInSupabase(expenseId: string): Promise<{ error?: string }> {
  if (!supabase) return {};
  const { error } = await supabase
    .from('expenses')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', expenseId);
  return error ? { error: error.message } : {};
}

export async function syncMealsInSupabase(
  roomId: string,
  monthKey: string,
  memberCounts: Record<MemberId, number>,
  guestMeals: GuestMeal[],
  weeklyMenu: WeeklyMenu
): Promise<{ error?: string }> {
  if (!supabase) return {};
  const monthId = await ensureMonthId(roomId, monthKey);
  if (monthId) {
    const { error: mealErr } = await supabase.from('meal_entries').upsert(
      {
        room_id: roomId,
        month_id: monthId,
        member_counts: memberCounts,
        guest_meals: guestMeals,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'room_id,month_id' }
    );
    if (mealErr) return { error: mealErr.message };
  }
  const { error: roomErr } = await supabase
    .from('rooms')
    .update({ weekly_menu: weeklyMenu })
    .eq('id', roomId);
  return roomErr ? { error: roomErr.message } : {};
}

export async function togglePaymentInSupabase(
  roomId: string,
  monthKey: string,
  transfer: SettlementTransfer,
  paid: boolean
): Promise<{ error?: string }> {
  if (!supabase) return {};
  const monthId = await ensureMonthId(roomId, monthKey);
  if (!monthId) return { error: 'Could not resolve month record' };

  const { error } = await supabase.from('payments').upsert(
    {
      room_id: roomId,
      month_id: monthId,
      transfer_key: transfer.id,
      from_member: transfer.from,
      to_member: transfer.to,
      amount_paise: transfer.amountPaise,
      status: paid ? 'Paid' : 'Pending',
      paid_at: paid ? new Date().toISOString() : null,
    },
    { onConflict: 'room_id,month_id,transfer_key' }
  );
  return error ? { error: error.message } : {};
}

export async function setMonthStatusInSupabase(
  roomId: string,
  monthKey: string,
  status: 'Open' | 'Closed'
): Promise<{ error?: string }> {
  if (!supabase) return {};
  const monthId = await ensureMonthId(roomId, monthKey);
  if (!monthId) return { error: 'Could not resolve month record' };
  const { error } = await supabase
    .from('months')
    .update({
      status,
      closed_at: status === 'Closed' ? new Date().toISOString() : null,
    })
    .eq('id', monthId);
  return error ? { error: error.message } : {};
}

export async function addMemberInSupabase(
  roomId: string,
  member: Member
): Promise<{ error?: string }> {
  if (!supabase) return {};
  const { error } = await supabase.from('members').insert({
    id: member.id,
    room_id: roomId,
    name: member.name,
    color: member.color,
    upi_id: member.upiId,
    role: member.role,
    claim_token: member.claimToken || null,
  });
  return error ? { error: error.message } : {};
}

export async function updateMemberInSupabase(
  memberId: string,
  name: string,
  upiId: string
): Promise<{ error?: string }> {
  if (!supabase) return {};
  const { error } = await supabase
    .from('members')
    .update({ name, upi_id: upiId })
    .eq('id', memberId);
  return error ? { error: error.message } : {};
}

export async function removeMemberInSupabase(memberId: string): Promise<{ error?: string }> {
  if (!supabase) return {};
  const { error } = await supabase.from('members').delete().eq('id', memberId);
  return error ? { error: error.message } : {};
}

export async function updateRoomConfigInSupabase(
  roomId: string,
  patch: {
    name?: string;
    currency?: CurrencyCode;
    default_split?: SplitType;
    language?: LanguageCode;
    categories?: CategoryMeta[];
  }
): Promise<{ error?: string }> {
  if (!supabase) return {};
  const { error } = await supabase.from('rooms').update(patch).eq('id', roomId);
  return error ? { error: error.message } : {};
}

export async function logActivityInSupabase(
  roomId: string,
  actorMemberId: string,
  action: string
): Promise<{ error?: string }> {
  if (!supabase) return {};
  const { error } = await supabase.from('activity_log').insert({
    room_id: roomId,
    actor_member_id: actorMemberId || null,
    action,
  });
  return error ? { error: error.message } : {};
}

export async function deleteMyAccountInSupabase(): Promise<{ error?: string }> {
  if (!supabase) return { error: 'Supabase not configured' };
  const { error } = await supabase.rpc('delete_my_account');
  return error ? { error: error.message } : {};
}
