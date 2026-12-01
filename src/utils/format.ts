import { CurrencyCode, SplitType } from '../types';

const CURRENCY_CONFIG: Record<CurrencyCode, { symbol: string; locale: string; rate: number }> = {
  INR: { symbol: '₹', locale: 'en-IN', rate: 1 },
  USD: { symbol: '$', locale: 'en-US', rate: 0.012 },
  EUR: { symbol: '€', locale: 'de-DE', rate: 0.011 },
  GBP: { symbol: '£', locale: 'en-GB', rate: 0.0095 },
};

export function formatMoney(
  amountPaise: number,
  currency: CurrencyCode = 'INR',
  withSign = false
): string {
  const cfg = CURRENCY_CONFIG[currency];
  const rupees = Math.abs(amountPaise) / 100;
  const converted = Math.round(rupees * cfg.rate);
  const formatted = new Intl.NumberFormat(cfg.locale, {
    maximumFractionDigits: 0,
  }).format(converted);

  if (withSign) {
    if (amountPaise > 0) return `+${cfg.symbol}${formatted}`;
    if (amountPaise < 0) return `-${cfg.symbol}${formatted}`;
  }
  return `${cfg.symbol}${formatted}`;
}

export function getCurrencySymbol(currency: CurrencyCode = 'INR'): string {
  return CURRENCY_CONFIG[currency].symbol;
}

export function formatShortDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export function formatFullDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return monthKey;
  return new Date(y, m - 1, 1).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });
}

export function shiftMonthKey(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return monthKey;
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function getDaysInMonthKey(monthKey: string): number {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return 30;
  return new Date(y, m, 0).getDate();
}

export function getTodayWeekdayKey(): 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun' {
  const map: ('sun' | 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat')[] = [
    'sun',
    'mon',
    'tue',
    'wed',
    'thu',
    'fri',
    'sat',
  ];
  return map[new Date().getDay()];
}

export const SPLIT_TYPE_LABELS: Record<SplitType, string> = {
  equal: 'Equal all',
  selected: 'Select members',
  meals: 'By meals',
  single: 'One member',
};
