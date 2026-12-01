import React, { useState } from 'react';
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Plus,
  Users,
  UtensilsCrossed,
} from 'lucide-react';
import { CategoryId, Expense, MemberId, RoomSplitState, ScreenId } from '../types';
import { MonthMetrics } from '../utils/calculations';
import {
  formatFullDate,
  formatMoney,
  formatMonthLabel,
  formatShortDate,
  getTodayWeekdayKey,
  SPLIT_TYPE_LABELS,
} from '../utils/format';
import { getTodayIso } from '../data/defaults';
import { AnimatedNumber } from '../components/AnimatedNumber';
import { Avatar } from '../components/Avatar';
import { BottomSheet } from '../components/BottomSheet';
import { CategoryBadge, CategoryIcon } from '../components/CategoryIcon';

interface HomeScreenProps {
  state: RoomSplitState;
  metrics: MonthMetrics;
  canInstallPwa: boolean;
  onOpenInstallGuide: () => void;
  onShiftMonth: (delta: number) => void;
  onNavigate: (screen: ScreenId, filterCategory?: CategoryId) => void;
  onOpenAdd: () => void;
  onEditExpense: (expense: Expense) => void;
  onSelectActiveMember: (memberId: MemberId) => void;
  instantNumbers?: boolean;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  state,
  metrics,
  canInstallPwa,
  onOpenInstallGuide,
  onShiftMonth,
  onNavigate,
  onOpenAdd,
  onEditExpense,
  onSelectActiveMember,
  instantNumbers = false,
}) => {
  const [memberSheetOpen, setMemberSheetOpen] = useState(false);

  const activeMember =
    state.members.find((m) => m.id === state.activeMemberId) || state.members[0];
  const activeSummary = activeMember
    ? metrics.memberSummaries[activeMember.id]
    : { paidPaise: 0, sharePaise: 0, balancePaise: 0, meals: 0 };

  const currency = state.settings.currency;
  const weekdayKey = getTodayWeekdayKey();
  const todayMenu = state.weeklyMenu[weekdayKey];
  const monthClosed = state.closedMonths.includes(state.month);

  const monthExpenses = state.expenses.filter(
    (e) => !e.deletedAt && e.date.startsWith(state.month)
  );
  const last5Expenses = [...monthExpenses]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 5);

  const paidIds = state.paidTransfersByMonth[state.month] || [];
  const pendingTransfers = metrics.transfers.filter((t) => !paidIds.includes(t.id));

  const balancePaise = activeSummary?.balancePaise || 0;
  const isGet = balancePaise > 0;
  const isOwe = balancePaise < 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Greeting & Real Today Date */}
      <header className="sub-header" style={{ paddingTop: 2 }}>
        <div>
          <div className="t-caption" style={{ fontWeight: 500 }}>
            {formatFullDate(getTodayIso())} • {state.room.name}
          </div>
          <h1 className="t-title" style={{ margin: '2px 0 0' }}>
            Hi, {activeMember?.name || 'Roommate'}
          </h1>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {canInstallPwa && (
            <button
              type="button"
              className="btn-sm-pill btn-secondary"
              onClick={onOpenInstallGuide}
              aria-label="Install app on phone"
              style={{ minHeight: 40 }}
            >
              <Download size={15} /> Install
            </button>
          )}
          {activeMember && (
            <button
              type="button"
              onClick={() => setMemberSheetOpen(true)}
              aria-label={`Switch active flatmate, currently ${activeMember.name}`}
              style={{
                minHeight: 44,
                padding: '4px 10px 4px 6px',
                borderRadius: 'var(--radius-pill)',
                background: 'var(--surface)',
                border: '1px solid var(--border)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              <Avatar member={activeMember} size={26} />
              <span>{activeMember.name}</span>
            </button>
          )}
        </div>
      </header>

      {/* Month Total Card with Dynamic Month Switcher */}
      <section className="card-hero" aria-label="Monthly total">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <button
              type="button"
              onClick={() => onShiftMonth(-1)}
              aria-label="Previous month"
              style={{
                width: 28,
                height: 28,
                borderRadius: 999,
                background: 'rgba(255,255,255,0.16)',
                color: '#FFFFFF',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ChevronLeft size={16} />
            </button>
            <span className="t-caption" style={{ fontWeight: 600, padding: '0 4px' }}>
              {formatMonthLabel(state.month)} • {monthClosed ? 'Closed' : 'Open'}
            </span>
            <button
              type="button"
              onClick={() => onShiftMonth(1)}
              aria-label="Next month"
              style={{
                width: 28,
                height: 28,
                borderRadius: 999,
                background: 'rgba(255,255,255,0.16)',
                color: '#FFFFFF',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ChevronRight size={16} />
            </button>
          </div>
          <span
            style={{
              fontSize: 12,
              fontWeight: 600,
              padding: '3px 10px',
              borderRadius: 999,
              background: 'rgba(255,255,255,0.16)',
            }}
          >
            {monthExpenses.length} {monthExpenses.length === 1 ? 'expense' : 'expenses'}
          </span>
        </div>

        <div className="t-amount-xl" style={{ marginTop: 8 }}>
          <AnimatedNumber
            valuePaise={metrics.totalSpendPaise}
            currency={currency}
            instant={instantNumbers}
          />
        </div>

        <div
          style={{
            marginTop: 10,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: 13,
            color: 'rgba(255,255,255,0.9)',
          }}
        >
          <span>
            Per-head avg:{' '}
            <strong className="tabular">{formatMoney(metrics.perHeadPaise, currency)}</strong>
          </span>
          <button
            type="button"
            onClick={() => onNavigate('members')}
            style={{
              color: '#FFFFFF',
              fontSize: 12.5,
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              textDecoration: 'underline',
              textUnderlineOffset: 3,
            }}
          >
            <Users size={14} /> {state.members.length} roommates
          </button>
        </div>
      </section>

      {/* You owe / You get Card */}
      <section className="card" aria-label="Your balance">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
              <span
                className={`status-badge ${
                  isGet ? 'badge-get' : isOwe ? 'badge-owe' : 'badge-pending'
                }`}
              >
                {isGet ? (
                  <>
                    <ArrowDownLeft size={14} /> You get
                  </>
                ) : isOwe ? (
                  <>
                    <ArrowUpRight size={14} /> You owe
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={14} /> Settled
                  </>
                )}
              </span>
              <span className="t-caption">
                Paid {formatMoney(activeSummary?.paidPaise || 0, currency)}
              </span>
            </div>
            <div
              className="t-amount-lg tabular"
              style={{
                color: isGet
                  ? 'var(--get-text)'
                  : isOwe
                  ? 'var(--owe-text)'
                  : 'var(--text-primary)',
              }}
            >
              <AnimatedNumber
                valuePaise={Math.abs(balancePaise)}
                currency={currency}
                instant={instantNumbers}
              />
            </div>
          </div>
          <button
            type="button"
            className="btn-pill btn-primary"
            style={{ minHeight: 48, padding: '0 16px', fontSize: 14 }}
            onClick={() => onNavigate('settlement')}
          >
            {pendingTransfers.length > 0 ? `Settle (${pendingTransfers.length})` : 'Settlement'}
            <ArrowRight size={16} />
          </button>
        </div>
      </section>

      {/* Today's Menu Strip */}
      <button
        type="button"
        className="card"
        onClick={() => onNavigate('menu')}
        aria-label="Open weekly menu"
        style={{
          width: '100%',
          padding: '12px 14px',
          textAlign: 'left',
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span
            style={{
              fontSize: 12.5,
              fontWeight: 700,
              color: 'var(--primary-text)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <UtensilsCrossed size={14} /> TODAY&apos;S MENU ({weekdayKey.toUpperCase()})
          </span>
          <span className="t-caption tabular" style={{ fontWeight: 600 }}>
            {metrics.totalMeals > 0
              ? `${formatMoney(metrics.mealRatePaise, currency)}/meal • ${metrics.totalMeals} meals`
              : 'Tap to plan meals'}
          </span>
        </div>
        <div className="t-caption" style={{ color: 'var(--text-primary)' }}>
          {todayMenu.breakfast || todayMenu.lunch || todayMenu.dinner ? (
            <>
              <strong>B:</strong> {todayMenu.breakfast || '—'} • <strong>L:</strong>{' '}
              {todayMenu.lunch || '—'} • <strong>D:</strong> {todayMenu.dinner || '—'}
            </>
          ) : (
            'No dishes added yet — tap to set breakfast, lunch, or dinner'
          )}
        </div>
      </button>

      {/* Category Spend Chips */}
      <section aria-label="Category spend">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <h2 className="t-section" style={{ margin: 0 }}>
            Categories
          </h2>
          <span className="t-caption">Tap to filter</span>
        </div>
        <div className="h-strip">
          {state.categories
            .filter((c) => c.enabled)
            .map((cat) => {
              const totalPaise = metrics.categoryTotalsPaise[cat.id] || 0;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onNavigate('expenses', cat.id)}
                  aria-label={`${cat.label}: ${formatMoney(totalPaise, currency)}`}
                  style={{
                    flexShrink: 0,
                    minHeight: 48,
                    padding: '8px 12px',
                    borderRadius: 14,
                    background: 'var(--surface)',
                    border: '1px solid var(--border)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    boxShadow: 'var(--shadow-sm)',
                  }}
                >
                  <span
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: 10,
                      background: cat.bgLight,
                      color: cat.color,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <CategoryIcon category={cat.id} size={15} />
                  </span>
                  <div style={{ textAlign: 'left' }}>
                    <div style={{ fontSize: 12, fontWeight: 600 }}>{cat.label}</div>
                    <div className="t-caption tabular" style={{ fontWeight: 600 }}>
                      {formatMoney(totalPaise, currency)}
                    </div>
                  </div>
                </button>
              );
            })}
        </div>
      </section>

      {/* Recent Expenses or Clean Empty State */}
      <section aria-label="Recent expenses">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <h2 className="t-section" style={{ margin: 0 }}>
            Recent expenses
          </h2>
          {monthExpenses.length > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('expenses')}
              style={{
                minHeight: 36,
                padding: '0 8px',
                fontSize: 13,
                fontWeight: 600,
                color: 'var(--primary-text)',
              }}
            >
              See all ({monthExpenses.length})
            </button>
          )}
        </div>

        {last5Expenses.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '22px 16px' }}>
            <div style={{ fontWeight: 700, fontSize: 15.5, marginBottom: 4 }}>
              No expenses in {formatMonthLabel(state.month)}
            </div>
            <div className="t-caption" style={{ marginBottom: 14 }}>
              Tap + Add below to log rent, groceries, or any shared bill in under 10 seconds.
            </div>
            <button type="button" className="btn-pill btn-primary" onClick={onOpenAdd}>
              <Plus size={18} /> Add first expense
            </button>
          </div>
        ) : (
          <div className="card" style={{ padding: 6 }}>
            {last5Expenses.map((exp, idx) => {
              const payer = state.members.find((m) => m.id === exp.paidBy);
              const catMeta = state.categories.find((c) => c.id === exp.category);
              const splitCount =
                exp.splitType === 'selected' && exp.includedMembers
                  ? `${exp.includedMembers.length} members`
                  : SPLIT_TYPE_LABELS[exp.splitType];
              return (
                <button
                  key={exp.id}
                  type="button"
                  onClick={() => onEditExpense(exp)}
                  aria-label={`Edit ${exp.title}, ${formatMoney(exp.amountPaise, currency)}`}
                  style={{
                    width: '100%',
                    minHeight: 56,
                    padding: '10px 10px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    textAlign: 'left',
                    borderTop: idx > 0 ? '1px solid var(--border)' : undefined,
                  }}
                >
                  <CategoryBadge category={exp.category} meta={catMeta} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontWeight: 600,
                        fontSize: 15,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {exp.title}
                    </div>
                    <div className="t-caption">
                      {payer?.name || 'Member'} paid • {splitCount}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div className="tabular" style={{ fontWeight: 600, fontSize: 15 }}>
                      {formatMoney(exp.amountPaise, currency)}
                    </div>
                    <div className="t-caption">{formatShortDate(exp.date)}</div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Switch Active Flatmate Sheet */}
      <BottomSheet
        open={memberSheetOpen}
        onClose={() => setMemberSheetOpen(false)}
        title="View as roommate"
        subtitle="Preview balances & settlements from any member's view"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {state.members.map((m) => {
            const sum = metrics.memberSummaries[m.id];
            const selected = m.id === state.activeMemberId;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  onSelectActiveMember(m.id);
                  setMemberSheetOpen(false);
                }}
                style={{
                  minHeight: 56,
                  padding: '10px 14px',
                  borderRadius: 14,
                  border: selected ? '2px solid var(--primary)' : '1px solid var(--border)',
                  background: selected ? 'var(--primary-soft)' : 'var(--surface)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Avatar member={m} size={34} />
                  <div style={{ textAlign: 'left' }}>
                    <div style={{ fontWeight: 600, fontSize: 15 }}>{m.name}</div>
                    <div className="t-caption">
                      {m.role === 'admin' ? `Admin • ${state.room.name}` : 'Roommate'}
                    </div>
                  </div>
                </div>
                <span
                  className={`tabular ${
                    (sum?.balancePaise || 0) >= 0 ? 'badge-get' : 'badge-owe'
                  } status-badge`}
                >
                  {formatMoney(sum?.balancePaise || 0, currency, true)}
                </span>
              </button>
            );
          })}
        </div>
      </BottomSheet>
    </div>
  );
};
