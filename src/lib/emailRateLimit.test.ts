import { beforeEach, describe, expect, it } from 'vitest';
import { getEmailRateStatus, markEmailRateLimited, recordAuthEmailSent } from './emailRateLimit';

describe('emailRateLimit', () => {
  beforeEach(() => {
    const store: Record<string, string> = {};
    (globalThis as unknown as { localStorage: Storage }).localStorage = {
      getItem: (k: string) => store[k] ?? null,
      setItem: (k: string, v: string) => {
        store[k] = v;
      },
      removeItem: (k: string) => {
        delete store[k];
      },
      clear: () => {
        Object.keys(store).forEach((k) => delete store[k]);
      },
      key: (i: number) => Object.keys(store)[i] ?? null,
      length: 0,
    };
  });

  it('tracks up to 2 auth emails per hour and resets after 60 minutes', () => {
    const t0 = 1_700_000_000_000;
    expect(getEmailRateStatus(t0).isLimited).toBe(false);

    recordAuthEmailSent(t0);
    expect(getEmailRateStatus(t0 + 1000).remaining).toBe(1);

    recordAuthEmailSent(t0 + 5_000);
    const limited = getEmailRateStatus(t0 + 10_000);
    expect(limited.isLimited).toBe(true);
    expect(limited.waitMinutes).toBe(60);

    // After 61 minutes, oldest entry expires and slot frees up
    const afterHour = getEmailRateStatus(t0 + 61 * 60 * 1000);
    expect(afterHour.isLimited).toBe(false);
    expect(afterHour.remaining).toBe(2);

    markEmailRateLimited(t0 + 62 * 60 * 1000);
    expect(getEmailRateStatus(t0 + 62 * 60 * 1000).isLimited).toBe(true);
  });
});
