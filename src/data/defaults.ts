import { CategoryMeta, DayKey, Member, RoomSplitState, WeeklyMenu } from '../types';

export const MEMBER_PALETTE = [
  '#FF6B35',
  '#635BFF',
  '#15803D',
  '#BE185D',
  '#0284C7',
  '#B45309',
  '#7C3AED',
  '#141416',
];

export const DEFAULT_CATEGORIES: CategoryMeta[] = [
  { id: 'rent', label: 'Rent', color: '#141416', bgLight: '#FFB68E', defaultSplit: 'equal', enabled: true },
  { id: 'wifi', label: 'Wi-Fi', color: '#141416', bgLight: '#C7B9FF', defaultSplit: 'equal', enabled: true },
  { id: 'maintenance', label: 'Maintenance', color: '#141416', bgLight: '#FFE066', defaultSplit: 'equal', enabled: true },
  { id: 'electricity', label: 'Electricity', color: '#141416', bgLight: '#BAE6FD', defaultSplit: 'selected', enabled: true },
  { id: 'water', label: 'Water bill', color: '#141416', bgLight: '#A5C9FF', defaultSplit: 'selected', enabled: true },
  { id: 'vegetables', label: 'Vegetables', color: '#141416', bgLight: '#A7F3B5', defaultSplit: 'selected', enabled: true },
  { id: 'drinking_water', label: 'Drinking water', color: '#141416', bgLight: '#D9F99D', defaultSplit: 'selected', enabled: true },
  { id: 'meals', label: 'Meals', color: '#141416', bgLight: '#FFD6E0', defaultSplit: 'meals', enabled: true },
];

export const DAY_KEYS: { key: DayKey; short: string; full: string }[] = [
  { key: 'mon', short: 'Mon', full: 'Monday' },
  { key: 'tue', short: 'Tue', full: 'Tuesday' },
  { key: 'wed', short: 'Wed', full: 'Wednesday' },
  { key: 'thu', short: 'Thu', full: 'Thursday' },
  { key: 'fri', short: 'Fri', full: 'Friday' },
  { key: 'sat', short: 'Sat', full: 'Saturday' },
  { key: 'sun', short: 'Sun', full: 'Sunday' },
];

export function createEmptyWeeklyMenu(): WeeklyMenu {
  return {
    mon: { breakfast: '', lunch: '', dinner: '' },
    tue: { breakfast: '', lunch: '', dinner: '' },
    wed: { breakfast: '', lunch: '', dinner: '' },
    thu: { breakfast: '', lunch: '', dinner: '' },
    fri: { breakfast: '', lunch: '', dinner: '' },
    sat: { breakfast: '', lunch: '', dinner: '' },
    sun: { breakfast: '', lunch: '', dinner: '' },
  };
}

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentMonthKey(): string {
  return getTodayIso().slice(0, 7);
}

export function createMemberObject(
  name: string,
  index: number,
  role: 'admin' | 'member' = 'member',
  upiId = ''
): Member {
  const clean = name.trim() || `Member ${index + 1}`;
  const slug =
    clean
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || `member-${index + 1}`;
  const token =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID().replace(/-/g, '')
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
  return {
    id: `${slug}-${index + 1}`,
    name: clean,
    initial: clean.charAt(0).toUpperCase(),
    color: MEMBER_PALETTE[index % MEMBER_PALETTE.length],
    badgeTextColor: '#FFFFFF',
    upiId: upiId.trim(),
    role,
    claimed: role === 'admin',
    claimToken: role === 'admin' ? null : token,
  };
}

export function generateInviteCode(roomName: string): string {
  const prefix = (roomName.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 4) || 'ROOM');
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `${prefix}-${rand}`;
}

export function createBlankState(): RoomSplitState {
  const month = getCurrentMonthKey();
  return {
    isOnboarded: false,
    room: {
      id: `room-${Date.now()}`,
      name: '',
      inviteCode: generateInviteCode('FLAT'),
    },
    members: [],
    activeMemberId: '',
    month,
    closedMonths: [],
    categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
    expenses: [],
    mealCountsByMonth: {},
    guestMealsByMonth: {},
    weeklyMenu: createEmptyWeeklyMenu(),
    paidTransfersByMonth: {},
    activityLog: [],
    settings: {
      currency: 'INR',
      theme: 'light',
      language: 'en',
      defaultSplit: 'equal',
      recurring: [],
    },
  };
}
