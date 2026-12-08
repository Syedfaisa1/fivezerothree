const EMAIL_LOG_KEY = 'roomsplit-auth-email-log';
const PENDING_GMAIL_KEY = 'roomsplit-pending-gmail-reminder';
const ONE_HOUR_MS = 60 * 60 * 1000;
const MAX_EMAILS_PER_HOUR = 2;

function readTimestamps(now = Date.now()): number[] {
  try {
    const raw = localStorage.getItem(EMAIL_LOG_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((n): n is number => typeof n === 'number' && Number.isFinite(n))
      .filter((ts) => now - ts < ONE_HOUR_MS)
      .sort((a, b) => a - b);
  } catch {
    return [];
  }
}

function writeTimestamps(timestamps: number[]): void {
  try {
    localStorage.setItem(EMAIL_LOG_KEY, JSON.stringify(timestamps));
  } catch {
    // Ignore storage quota errors
  }
}

export interface EmailRateStatus {
  usedLastHour: number;
  remaining: number;
  isLimited: boolean;
  waitMinutes: number;
  resetAtMs: number | null;
}

/**
 * Checks how many auth emails were sent in the past 60 minutes (max 2/hr).
 */
export function getEmailRateStatus(now = Date.now()): EmailRateStatus {
  const active = readTimestamps(now);
  const usedLastHour = active.length;
  const remaining = Math.max(0, MAX_EMAILS_PER_HOUR - usedLastHour);
  const isLimited = usedLastHour >= MAX_EMAILS_PER_HOUR;
  const oldest = active[0] ?? null;
  const resetAtMs = isLimited && oldest !== null ? oldest + ONE_HOUR_MS : null;
  const waitMinutes =
    resetAtMs !== null ? Math.max(1, Math.ceil((resetAtMs - now) / 60000)) : 0;

  return { usedLastHour, remaining, isLimited, waitMinutes, resetAtMs };
}

/**
 * Records an auth email attempt so the 2/hr tracker stays accurate.
 */
export function recordAuthEmailSent(now = Date.now()): EmailRateStatus {
  const active = readTimestamps(now);
  active.push(now);
  writeTimestamps(active);
  return getEmailRateStatus(now);
}

/**
 * Marks the 2/hr bucket full when Supabase itself returns a rate-limit error.
 */
export function markEmailRateLimited(now = Date.now()): EmailRateStatus {
  const active = readTimestamps(now);
  while (active.length < MAX_EMAILS_PER_HOUR) {
    active.push(now);
  }
  writeTimestamps(active);
  return getEmailRateStatus(now);
}

export function setGmailReminderPending(email: string | null): void {
  try {
    if (email && email.trim()) {
      localStorage.setItem(PENDING_GMAIL_KEY, email.trim());
    } else {
      localStorage.removeItem(PENDING_GMAIL_KEY);
    }
  } catch {
    // Ignore
  }
}

export function getGmailReminderPending(): string | null {
  try {
    return localStorage.getItem(PENDING_GMAIL_KEY);
  } catch {
    return null;
  }
}
