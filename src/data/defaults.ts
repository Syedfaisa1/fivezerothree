import { CategoryMeta, DayKey, Member, RoomSplitState, WeeklyMenu } from '../types';

export const MEMBER_PALETTE = [
  '#0F766E',
  '#4F46E5',
  '#B45309',
  '#BE185D',
  '#0369A1',
  '#15803D',
  '#7C3AED',
  '#C2410C',
];

export const DEFAULT_CATEGORIES: CategoryMeta[] = [
  { id: 'rent', label: 'Rent', color: '#0F766E', bgLight: '#E6F4F1', defaultSplit: 'equal', enabled: true },
  { id: 'wifi', label: 'Wi-Fi', color: '#0369A1', bgLight: '#E0F2FE', defaultSplit: 'equal', enabled: true },
  { id: 'maintenance', label: 'Maintenance', color: '#475569', bgLight: '#EDF1F5', defaultSplit: 'equal', enabled: true },
  { id: 'electricity', label: 'Electricity', color: '#B45309', bgLight: '#FEF3C7', defaultSplit: 'selected', enabled: true },
  { id: 'water', label: 'Water bill', color: '#0284C7', bgLight: '#E0F2FE', defaultSplit: 'selected', enabled: true },
  { id: 'vegetables', label: 'Vegetables', color: '#15803D', bgLight: '#DCFCE7', defaultSplit: 'selected', enabled: true },
  { id: 'drinking_water', label: 'Drinking water', color: '#0E7490', bgLight: '#CFFAFE', defaultSplit: 'selected', enabled: true },
  { id: 'meals', label: 'Meals', color: '#C2410C', bgLight: '#FFEDD5', defaultSplit: 'meals', enabled: true },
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
  return {
    id: `${slug}-${index + 1}`,
    name: clean,
    initial: clean.charAt(0).toUpperCase(),
    color: MEMBER_PALETTE[index % MEMBER_PALETTE.length],
    badgeTextColor: '#FFFFFF',
    upiId: upiId.trim(),
    role,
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
