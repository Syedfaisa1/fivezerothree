import React, { useRef, useState } from 'react';
import {
  History,
  Lock,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { CategoryId, Expense, Member, MemberId, RoomSplitState } from '../types';
import { computeEffectiveMeals, computeExpenseSharesPaise } from '../utils/calculations';
import { formatFullDate, formatMoney, formatMonthLabel, SPLIT_TYPE_LABELS } from '../utils/format';
import { BottomSheet } from '../components/BottomSheet';
import { CategoryBadge } from '../components/CategoryIcon';

interface ExpensesScreenProps {
  state: RoomSplitState;
  initialCategoryFilter?: CategoryId | 'all';
  onEditExpense: (expense: Expense) => void;
  onDeleteExpense: (expenseId: string) => void;
  onOpenAdd: () => void;
}

interface SwipeRowProps {
  expense: Expense;
  state: RoomSplitState;
  payer?: Member;
  canModify: boolean;
  onDetail: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

const SwipeExpenseRow: React.FC<SwipeRowProps> = ({
  expense,
  state,
  payer,
  canModify,
  onDetail,
  onEdit,
  onDelete,
}) => {
  const [offsetX, setOffsetX] = useState(0);
  const startX = useRef<number | null>(null);
  const currency = state.settings.currency;
  const catMeta = state.categories.find((c) => c.id === expense.category);

  const onPointerDown = (e: React.PointerEvent) => {
    if (!canModify) return;
    startX.current = e.clientX;
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (startX.current === null || !canModify) return;
    const dx = e.clientX - startX.current;
    if (Math.abs(dx) > 6) {
      setOffsetX(Math.max(-96, Math.min(96, dx)));
    }
  };

  const onPointerEnd = () => {
    if (offsetX <= -64 && canModify) {
      onDelete();
    } else if (offsetX >= 64 && canModify) {
      onEdit();
    }
    setOffsetX(0);
    startX.current = null;
  };

  const splitLabel =
    expense.splitType === 'selected' && expense.includedMembers
      ? `${expense.includedMembers.length} members`
      : SPLIT_TYPE_LABELS[expense.splitType];

  return (
    <div className="swipe-container" data-swipe-row={canModify ? 'true' : undefined}>
      <div
        className="swipe-bg"
        style={{
          background:
            offsetX < 0
              ? 'var(--owe-bg)'
              : offsetX > 0
              ? 'var(--primary-soft)'
              : 'var(--surface-subtle)',
        }}
        aria-hidden="true"
      >
        <span style={{ color: 'var(--primary-text)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          <Pencil size={15} /> Edit
        </span>
        <span style={{ color: 'var(--owe-text)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          Delete <Trash2 size={15} />
        </span>
      </div>

      <div
        className="swipe-card"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        style={{
          transform: `translateX(${offsetX}px)`,
          display: 'flex',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <button
          type="button"
          onClick={onDetail}
          aria-label={`View details for ${expense.title}`}
          style={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: 12, textAlign: 'left' }}
        >
          <CategoryBadge category={expense.category} meta={catMeta} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 600, fontSize: 15 }}>{expense.title}</div>
            <div className="t-caption" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {payer?.name || 'Member'} paid • {splitLabel}
              {expense.note ? ` • ${expense.note}` : ''}
            </div>
          </div>
        </button>
        <div style={{ textAlign: 'right', flexShrink: 0 }}>
          <div className="tabular" style={{ fontWeight: 700, fontSize: 15 }}>
            {formatMoney(expense.amountPaise, currency)}
          </div>
          {canModify && (
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 2, marginTop: 2 }}>
              <button
                type="button"
                onClick={onEdit}
                aria-label={`Edit ${expense.title}`}
                style={{ padding: '2px 6px', color: 'var(--primary-text)', fontSize: 11.5, fontWeight: 600 }}
              >
                Edit
              </button>
              <button
                type="button"
                onClick={onDelete}
                aria-label={`Delete ${expense.title}`}
                style={{ padding: '2px 6px', color: 'var(--owe-text)', fontSize: 11.5, fontWeight: 600 }}
              >
                Delete
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const ExpensesScreen: React.FC<ExpensesScreenProps> = ({
  state,
  initialCategoryFilter = 'all',
  onEditExpense,
  onDeleteExpense,
  onOpenAdd,
}) => {
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CategoryId | 'all'>(initialCategoryFilter);
  const [paidByFilter, setPaidByFilter] = useState<MemberId | 'all'>('all');
  const [memberFilter, setMemberFilter] = useState<MemberId | 'all'>('all');
  const [detailExpense, setDetailExpense] = useState<Expense | null>(null);

  const effectiveMeals = computeEffectiveMeals(
    state.members,
    state.mealCountsByMonth[state.month] || {},
    state.guestMealsByMonth[state.month] || []
  );
  const currency = state.settings.currency;
  const monthClosed = state.closedMonths.includes(state.month);
  const activeMember = state.members.find((m) => m.id === state.activeMemberId);
  const isAdmin = activeMember?.role === 'admin';
  const canModifyExpense = (exp: Expense) =>
    !monthClosed && (isAdmin || exp.createdBy === state.activeMemberId);
  const activeExpenses = state.expenses.filter(
    (e) => !e.deletedAt && e.date.startsWith(state.month)
  );

  const filtered = activeExpenses
    .filter((exp) => {
      if (categoryFilter !== 'all' && exp.category !== categoryFilter) return false;
      if (paidByFilter !== 'all' && exp.paidBy !== paidByFilter) return false;
      if (memberFilter !== 'all') {
        const shares = computeExpenseSharesPaise(exp, state.members, effectiveMeals);
        if ((shares[memberFilter] || 0) <= 0 && exp.paidBy !== memberFilter) return false;
      }
      if (query.trim()) {
        const q = query.toLowerCase();
        const payer = state.members.find((m) => m.id === exp.paidBy)?.name.toLowerCase() || '';
        if (
          !exp.title.toLowerCase().includes(q) &&
          !(exp.note || '').toLowerCase().includes(q) &&
          !payer.includes(q)
        ) {
          return false;
        }
      }
      return true;
    })
    .sort((a, b) => b.date.localeCompare(a.date));

  const grouped: Record<string, Expense[]> = {};
  for (const exp of filtered) {
    if (!grouped[exp.date]) grouped[exp.date] = [];
    grouped[exp.date].push(exp);
  }
  const dateKeys = Object.keys(grouped).sort((a, b) => b.localeCompare(a));

  const clearFilters = () => {
    setQuery('');
    setCategoryFilter('all');
    setPaidByFilter('all');
    setMemberFilter('all');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <header className="sub-header">
        <div>
          <h1 className="t-title" style={{ margin: 0 }}>
            Expenses
          </h1>
          <div className="t-caption">
            {monthClosed ? (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Lock size={12} /> {formatMonthLabel(state.month)} closed
              </span>
            ) : (
              `${formatMonthLabel(state.month)} • Swipe left/right`
            )}
          </div>
        </div>
        <span className="t-caption tabular" style={{ fontWeight: 700 }}>
          {filtered.length} items
        </span>
      </header>

      {/* Search */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '0 12px',
          minHeight: 48,
          borderRadius: 14,
          background: 'var(--surface)',
          border: '1px solid var(--border)',
        }}
      >
        <Search size={18} color="var(--text-secondary)" aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search category, note, or roommate..."
          aria-label="Search expenses"
          style={{
            flex: 1,
            border: 'none',
            background: 'transparent',
            outline: 'none',
            fontSize: 15,
            minHeight: 44,
          }}
        />
        {query && (
          <button type="button" onClick={() => setQuery('')} aria-label="Clear search">
            <X size={16} />
          </button>
        )}
      </div>

      {/* Category Filter Strip */}
      <div className="h-strip">
        <button
          type="button"
          onClick={() => setCategoryFilter('all')}
          style={{
            flexShrink: 0,
            minHeight: 36,
            padding: '4px 12px',
            borderRadius: 999,
            fontSize: 12.5,
            fontWeight: 600,
            background: categoryFilter === 'all' ? 'var(--primary)' : 'var(--surface)',
            color: categoryFilter === 'all' ? '#FFFFFF' : 'var(--text-primary)',
            border: '1px solid var(--border)',
          }}
        >
          All categories
        </button>
        {state.categories
          .filter((c) => c.enabled)
          .map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategoryFilter(c.id)}
              style={{
                flexShrink: 0,
                minHeight: 36,
                padding: '4px 12px',
                borderRadius: 999,
                fontSize: 12.5,
                fontWeight: 600,
                background: categoryFilter === c.id ? c.color : 'var(--surface)',
                color: categoryFilter === c.id ? '#FFFFFF' : 'var(--text-primary)',
                border: '1px solid var(--border)',
              }}
            >
              {c.label}
            </button>
          ))}
      </div>

      {/* Paid-by & Member filters */}
      <div style={{ display: 'flex', gap: 8 }}>
        <select
          aria-label="Filter by paid by"
          value={paidByFilter}
          onChange={(e) => setPaidByFilter(e.target.value)}
          style={{
            flex: 1,
            height: 40,
            padding: '0 10px',
            borderRadius: 12,
            border: '1px solid var(--border)',
            background: 'var(--surface)',
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          <option value="all">Paid by: Anyone</option>
          {state.members.map((m) => (
            <option key={m.id} value={m.id}>
              Paid by: {m.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by member involved"
          value={memberFilter}
          onChange={(e) => setMemberFilter(e.target.value)}
          style={{
            flex: 1,
            height: 40,
            padding: '0 10px',
            borderRadius: 12,
            border: '1px solid var(--border)',
            background: 'var(--surface)',
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          <option value="all">Member: All</option>
          {state.members.map((m) => (
            <option key={m.id} value={m.id}>
              Involving: {m.name}
            </option>
          ))}
        </select>
      </div>

      {/* Grouped Expense List or Empty State */}
      {dateKeys.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '28px 16px' }}>
          <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 6 }}>
            {activeExpenses.length === 0 ? 'No expenses yet' : 'No matching expenses'}
          </div>
          <div className="t-caption" style={{ marginBottom: 16 }}>
            {activeExpenses.length === 0
              ? `Log your first bill for ${formatMonthLabel(state.month)}.`
              : 'Try clearing your filters or log a new expense.'}
          </div>
          <button
            type="button"
            className="btn-pill btn-primary"
            onClick={activeExpenses.length === 0 ? onOpenAdd : clearFilters}
          >
            {activeExpenses.length === 0 ? (
              <>
                <Plus size={18} /> Add Expense
              </>
            ) : (
              'Clear filters'
            )}
          </button>
        </div>
      ) : (
        dateKeys.map((dateKey) => (
          <div key={dateKey} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="t-caption" style={{ fontWeight: 700, paddingLeft: 2 }}>
              {formatFullDate(dateKey)}
            </div>
            {grouped[dateKey].map((exp) => (
              <SwipeExpenseRow
                key={exp.id}
                expense={exp}
                state={state}
                payer={state.members.find((m) => m.id === exp.paidBy)}
                canModify={canModifyExpense(exp)}
                onDetail={() => setDetailExpense(exp)}
                onEdit={() => onEditExpense(exp)}
                onDelete={() => onDeleteExpense(exp.id)}
              />
            ))}
          </div>
        ))
      )}

      {/* Detail + Edit History Sheet */}
      <BottomSheet
        open={Boolean(detailExpense)}
        onClose={() => setDetailExpense(null)}
        title={detailExpense ? detailExpense.title : 'Expense details'}
        subtitle={detailExpense ? formatFullDate(detailExpense.date) : ''}
      >
        {detailExpense && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div
              style={{
                padding: 14,
                borderRadius: 14,
                background: 'var(--surface-subtle)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div>
                <div className="t-caption">
                  Paid by {state.members.find((m) => m.id === detailExpense.paidBy)?.name || 'Member'}
                </div>
                <div style={{ fontWeight: 600 }}>
                  {SPLIT_TYPE_LABELS[detailExpense.splitType]}
                </div>
              </div>
              <div className="t-amount-lg tabular" style={{ color: 'var(--primary-text)' }}>
                {formatMoney(detailExpense.amountPaise, currency)}
              </div>
            </div>

            {detailExpense.note && (
              <div className="t-body" style={{ color: 'var(--text-secondary)' }}>
                Note: {detailExpense.note}
              </div>
            )}

            <div>
              <div className="t-caption" style={{ fontWeight: 700, marginBottom: 6 }}>
                Per-member split
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: `repeat(${Math.min(5, Math.max(2, state.members.length))}, 1fr)`,
                  gap: 6,
                }}
              >
                {(() => {
                  const shares = computeExpenseSharesPaise(
                    detailExpense,
                    state.members,
                    effectiveMeals
                  );
                  return state.members.map((m) => (
                    <div
                      key={m.id}
                      style={{
                        padding: 8,
                        borderRadius: 10,
                        background: 'var(--surface-subtle)',
                        textAlign: 'center',
                      }}
                    >
                      <div style={{ fontSize: 11 }}>{m.name}</div>
                      <div className="tabular" style={{ fontWeight: 700, fontSize: 12.5 }}>
                        {formatMoney(shares[m.id] || 0, currency)}
                      </div>
                    </div>
                  ));
                })()}
              </div>
            </div>

            {detailExpense.history && detailExpense.history.length > 0 && (
              <div>
                <div
                  className="t-caption"
                  style={{ fontWeight: 700, marginBottom: 6, display: 'flex', alignItems: 'center', gap: 5 }}
                >
                  <History size={13} /> Edit history
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {detailExpense.history.map((h, i) => (
                    <div key={i} className="t-caption" style={{ padding: '6px 10px', borderRadius: 8, background: 'var(--surface-subtle)' }}>
                      <strong>{state.members.find((m) => m.id === h.by)?.name || 'Member'}</strong>:{' '}
                      {h.summary}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {canModifyExpense(detailExpense) && (
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="btn-pill btn-primary"
                  style={{ flex: 1 }}
                  onClick={() => {
                    const target = detailExpense;
                    setDetailExpense(null);
                    onEditExpense(target);
                  }}
                >
                  <Pencil size={16} /> Edit
                </button>
                <button
                  type="button"
                  className="btn-pill btn-secondary"
                  style={{ flex: 1, color: 'var(--owe-text)' }}
                  onClick={() => {
                    const id = detailExpense.id;
                    setDetailExpense(null);
                    onDeleteExpense(id);
                  }}
                >
                  <Trash2 size={16} /> Delete
                </button>
              </div>
            )}
          </div>
        )}
      </BottomSheet>
    </div>
  );
};
