export type MemberId = string;

export type CategoryId = string;

export type SplitType = 'equal' | 'selected' | 'meals' | 'single';

export type ScreenId =
  | 'home'
  | 'expenses'
  | 'menu'
  | 'more'
  | 'games'
  | 'members'
  | 'settlement'
  | 'reports'
  | 'settings';

export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP';
export type ThemeMode = 'light' | 'dark' | 'system';
export type LanguageCode = 'en' | 'hi' | 'te';

export interface Member {
  id: MemberId;
  name: string;
  initial: string;
  color: string;
  badgeTextColor: string;
  upiId: string;
  role: 'admin' | 'member';
  claimed?: boolean;
  claimToken?: string | null;
}

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  color: string;
  bgLight: string;
  defaultSplit: SplitType;
  enabled: boolean;
}

export interface ExpenseEditLog {
  at: string;
  by: MemberId;
  summary: string;
}

export interface Expense {
  id: string;
  title: string;
  amountPaise: number;
  category: CategoryId;
  date: string; // YYYY-MM-DD
  paidBy: MemberId;
  splitType: SplitType;
  includedMembers?: MemberId[];
  singleMember?: MemberId;
  note?: string;
  createdBy: MemberId;
  deletedAt?: string | null;
  history?: ExpenseEditLog[];
}

export type DayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';
export type MealSlotKey = 'breakfast' | 'lunch' | 'dinner';

export interface DayMenu {
  breakfast: string;
  lunch: string;
  dinner: string;
}

export type WeeklyMenu = Record<DayKey, DayMenu>;

export interface GuestMeal {
  id: string;
  hostMemberId: MemberId;
  count: number;
  note: string;
}

export interface SettlementTransfer {
  id: string;
  from: MemberId;
  to: MemberId;
  amountPaise: number;
}

export interface RecurringRule {
  id: string;
  title: string;
  category: CategoryId;
  amountPaise: number;
  dayOfMonth: number;
  paidBy: MemberId;
  splitType: SplitType;
  enabled: boolean;
}

export interface ActivityItem {
  id: string;
  at: string;
  actor: MemberId;
  text: string;
}

export interface RoomInfo {
  id: string;
  name: string;
  inviteCode: string;
}

export interface AppSettings {
  currency: CurrencyCode;
  theme: ThemeMode;
  language: LanguageCode;
  defaultSplit: SplitType;
  recurring: RecurringRule[];
}

export interface RoomSplitState {
  isOnboarded: boolean;
  room: RoomInfo;
  members: Member[];
  activeMemberId: MemberId;
  month: string; // YYYY-MM
  closedMonths: string[];
  categories: CategoryMeta[];
  expenses: Expense[];
  mealCountsByMonth: Record<string, Record<MemberId, number>>;
  guestMealsByMonth: Record<string, GuestMeal[]>;
  weeklyMenu: WeeklyMenu;
  paidTransfersByMonth: Record<string, string[]>;
  activityLog: ActivityItem[];
  settings: AppSettings;
}
