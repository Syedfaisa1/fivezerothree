import {
  setMonthStatusInSupabase,
  softDeleteExpenseInSupabase,
  togglePaymentInSupabase,
  upsertExpenseInSupabase,
} from './roomSync';
import { isSupabaseConfigured } from './supabase';
import { Expense, SettlementTransfer } from '../types';

export interface OfflineAction {
  id: string;
  createdAt: string;
  type: 'save_expense' | 'delete_expense' | 'toggle_payment' | 'update_meals' | 'close_month';
  payload: Record<string, unknown>;
}

const QUEUE_KEY = 'roomsplit-offline-queue-v1';

export function getOfflineQueue(): OfflineAction[] {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    return raw ? (JSON.parse(raw) as OfflineAction[]) : [];
  } catch {
    return [];
  }
}

export function enqueueOfflineAction(
  type: OfflineAction['type'],
  payload: Record<string, unknown>
): OfflineAction[] {
  const queue = getOfflineQueue();
  const next: OfflineAction[] = [
    ...queue,
    {
      id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: new Date().toISOString(),
      type,
      payload,
    },
  ];
  try {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage limit
  }
  return next;
}

export async function flushOfflineQueue(): Promise<{ flushed: number; remaining: number }> {
  const queue = getOfflineQueue();
  if (queue.length === 0) return { flushed: 0, remaining: 0 };
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { flushed: 0, remaining: queue.length };
  }

  if (isSupabaseConfigured) {
    for (const action of queue) {
      const p = action.payload;
      if (action.type === 'save_expense' && p.roomId && p.expense) {
        await upsertExpenseInSupabase(
          p.roomId as string,
          p.expense as Expense,
          Boolean(p.isNew)
        );
      } else if (action.type === 'delete_expense' && p.expenseId) {
        await softDeleteExpenseInSupabase(p.expenseId as string);
      } else if (action.type === 'toggle_payment' && p.roomId && p.monthKey && p.transfer) {
        await togglePaymentInSupabase(
          p.roomId as string,
          p.monthKey as string,
          p.transfer as SettlementTransfer,
          Boolean(p.paid)
        );
      } else if (action.type === 'close_month' && p.roomId && p.monthKey && p.status) {
        await setMonthStatusInSupabase(
          p.roomId as string,
          p.monthKey as string,
          p.status as 'Open' | 'Closed'
        );
      }
    }
  }

  try {
    localStorage.removeItem(QUEUE_KEY);
  } catch {
    // Ignore
  }
  return { flushed: queue.length, remaining: 0 };
}
