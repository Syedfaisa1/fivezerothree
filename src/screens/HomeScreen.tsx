import React, { useEffect, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Gamepad2,
  Mail,
  Plus,
  Users,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import {
  getEmailRateStatus,
  getGmailReminderPending,
  setGmailReminderPending,
} from '../lib/emailRateLimit';
import { CategoryId, Expense, RoomSplitState, ScreenId } from '../types';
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
import { CategoryBadge, CategoryIcon } from '../components/CategoryIcon';
import { MintStickerMascot } from '../components/PlayfulMascot';

interface HomeScreenProps {
  state: RoomSplitState;
  metrics: MonthMetrics;
  onShiftMonth: (delta: number) => void;
  onNavigate: (screen: ScreenId, filterCategory?: CategoryId) => void;
  onOpenAdd: () => void;
  onEditExpense: (expense: Expense) => void;
  onOpenProfileSidebar: () => void;
  instantNumbers?: boolean;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  state,
  metrics,
  onShiftMonth,
  onNavigate,
  onOpenAdd,
  onEditExpense,
  onOpenProfileSidebar,
  instantNumbers = false,
}) => {
  const [pendingGmail, setPendingGmail] = useState<string | null>(() => getGmailReminderPending());
  const [rateStatus, setRateStatus] = useState(() => getEmailRateStatus());
  const [heroSlide, setHeroSlide] = useState<0 | 1>(0);
  const [heroPaused, setHeroPaused] = useState(false);
  const heroSwipeRef = React.useRef<{ x: number; y: number } | null>(null);
  const heroDraggedRef = React.useRef(false);

  useEffect(() => {
    if (heroPaused) return;
    const id = window.setInterval(() => {
      setHeroSlide((prev) => (prev === 0 ? 1 : 0));
    }, 4500);
    return () => window.clearInterval(id);
  }, [heroPaused]);

  useEffect(() => {
    if (!pendingGmail) return;
    const id = window.setInterval(() => {
      setRateStatus(getEmailRateStatus());
    }, 30000);
    return () => window.clearInterval(id);
  }, [pendingGmail]);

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
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Greeting & Date */}
      <header className="sub-header" style={{ paddingTop: 2 }}>
        <div>
          <div className="t-caption" style={{ fontWeight: 600 }}>
            {formatFullDate(getTodayIso())} • {state.room.name}
          </div>
          <h1 className="t-title" style={{ margin: '2px 0 0' }}>
            Hi, {activeMember?.name || 'Roommate'}
          </h1>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            type="button"
            className="btn-sm-pill btn-primary home-desktop-add-btn"
            onClick={onOpenAdd}
          >
            <Plus size={16} /> Add Expense
          </button>
          {activeMember && (
            <button
              type="button"
              className="home-profile-btn"
              onClick={onOpenProfileSidebar}
              aria-label={`Open profile menu for ${activeMember.name}`}
              style={{
                minHeight: 44,
                padding: '4px 10px 4px 5px',
                borderRadius: 'var(--radius-pill)',
                background: 'var(--surface)',
                border: '1.5px solid var(--border)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 13,
                fontWeight: 700,
              }}
            >
              <Avatar member={activeMember} size={28} />
              <span>{activeMember.name}</span>
            </button>
          )}
        </div>
      </header>

      {/* In-App Gmail / Email Verification Reminder (respects 2/hr limit) */}
      {pendingGmail && (
        <div
          className={rateStatus.isLimited ? 'bento-yellow' : 'bento-mint'}
          style={{
            borderRadius: 18,
            padding: '10px 14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
          }}
        >
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 9,
              textAlign: 'left',
              flex: 1,
              color: '#141416',
            }}
          >
            <Mail size={18} style={{ flexShrink: 0 }} />
            <div style={{ fontSize: 12.5, lineHeight: 1.35 }}>
              <div style={{ fontWeight: 800 }}>
                {rateStatus.isLimited
                  ? `Gmail reminder queued (~${rateStatus.waitMinutes}m left)`
                  : pendingGmail === 'add-gmail'
                  ? 'Add your Gmail to secure your account'
                  : '1-hr email limit free. Verify your Gmail'}
              </div>
              <div style={{ opacity: 0.85 }}>
                {rateStatus.isLimited
                  ? 'We will remind you after the 1-hr limit resets.'
                  : pendingGmail === 'add-gmail'
                  ? 'Tap to add your Gmail in Settings so you never lose access.'
                  : `Tap to confirm ${pendingGmail} so you never lose account access.`}
              </div>
            </div>
          </button>
          <button
            type="button"
            aria-label="Dismiss Gmail reminder"
            onClick={() => {
              setGmailReminderPending(null);
              setPendingGmail(null);
            }}
            style={{ padding: 4, color: '#141416', opacity: 0.7 }}
          >
            <X size={16} />
          </button>
        </div>
      )}

      <div className="home-desktop-grid">
      <div className="home-left-col">
      {/* Auto-Sliding Hero Bento Carousel: Monthly Total + Fun Games */}
      <div
        data-no-tab-swipe="true"
        onMouseEnter={() => setHeroPaused(true)}
        onMouseLeave={() => {
          setHeroPaused(false);
          heroSwipeRef.current = null;
        }}
        onTouchStart={() => setHeroPaused(true)}
        onTouchEnd={() => setHeroPaused(false)}
        onPointerDown={(e) => {
          if (e.button !== 0 && e.pointerType === 'mouse') return;
          heroDraggedRef.current = false;
          heroSwipeRef.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerUp={(e) => {
          const start = heroSwipeRef.current;
          heroSwipeRef.current = null;
          if (!start) return;
          const dx = e.clientX - start.x;
          const dy = e.clientY - start.y;
          if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.15) {
            heroDraggedRef.current = true;
            setHeroSlide(dx < 0 ? 1 : 0);
          }
        }}
        onPointerCancel={() => {
          heroSwipeRef.current = null;
        }}
        onClickCapture={(e) => {
          if (heroDraggedRef.current) {
            e.preventDefault();
            e.stopPropagation();
            heroDraggedRef.current = false;
          }
        }}
        style={{ display: 'flex', flexDirection: 'column', gap: 8, touchAction: 'pan-y' }}
      >
        <div
          style={{
            overflow: 'hidden',
            borderRadius: 26,
            boxShadow: 'var(--shadow-md)',
          }}
        >
          <div
            style={{
              display: 'flex',
              transform: `translateX(-${heroSlide * 100}%)`,
              transition: 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            {/* Slide 1: Monthly Total */}
            <section
              className="bento-orange"
              aria-label="Monthly total"
              style={{
                flex: '0 0 100%',
                width: '100%',
                borderRadius: 26,
                boxShadow: 'none',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <button
                    type="button"
                    onClick={() => onShiftMonth(-1)}
                    aria-label="Previous month"
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: 999,
                      background: 'rgba(20,20,22,0.12)',
                      color: '#141416',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <span style={{ fontSize: 13, fontWeight: 800, padding: '0 4px', color: '#141416' }}>
                    {formatMonthLabel(state.month)} • {monthClosed ? 'Closed' : 'Open'}
                  </span>
                  <button
                    type="button"
                    onClick={() => onShiftMonth(1)}
                    aria-label="Next month"
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: 999,
                      background: 'rgba(20,20,22,0.12)',
                      color: '#141416',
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
                    fontWeight: 800,
                    padding: '4px 10px',
                    borderRadius: 999,
                    background: '#141416',
                    color: '#FFFFFF',
                  }}
                >
                  {monthExpenses.length} {monthExpenses.length === 1 ? 'expense' : 'expenses'}
                </span>
              </div>

              <div className="t-amount-xl" style={{ marginTop: 12, color: '#141416' }}>
                <AnimatedNumber
                  valuePaise={metrics.totalSpendPaise}
                  currency={currency}
                  instant={instantNumbers}
                />
              </div>

              <div
                style={{
                  marginTop: 12,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  fontSize: 13,
                  fontWeight: 600,
                  color: '#141416',
                }}
              >
                <span
                  style={{
                    padding: '5px 11px',
                    borderRadius: 999,
                    background: 'rgba(255,255,255,0.65)',
                  }}
                >
                  Per head:{' '}
                  <strong className="tabular">{formatMoney(metrics.perHeadPaise, currency)}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('members')}
                  style={{
                    padding: '4px 6px 4px 12px',
                    borderRadius: 999,
                    background: '#141416',
                    color: '#FFFFFF',
                    fontSize: 12.5,
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <Users size={13} /> {state.members.length} roommates
                  <span className="circle-arrow-btn" style={{ width: 26, height: 26 }}>
                    <ArrowUpRight size={14} />
                  </span>
                </button>
              </div>
            </section>

            {/* Slide 2: Fun Games Promo */}
            <section
              aria-label="Fun Games"
              style={{
                flex: '0 0 100%',
                width: '100%',
                borderRadius: 26,
                padding: '18px 16px',
                background: 'linear-gradient(135deg, #CCFBF1 0%, #BAE6FD 55%, #C7B9FF 100%)',
                color: '#141416',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 10,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span
                  style={{
                    fontSize: 11.5,
                    fontWeight: 800,
                    padding: '4px 10px',
                    borderRadius: 999,
                    background: 'rgba(255,255,255,0.75)',
                    color: '#141416',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                  }}
                >
                  <Gamepad2 size={13} /> MORE THAN JUST SPLITS
                </span>
                <span
                  style={{
                    fontSize: 11.5,
                    fontWeight: 800,
                    padding: '4px 10px',
                    borderRadius: 999,
                    background: '#141416',
                    color: '#FFFFFF',
                  }}
                >
                  Fun Games
                </span>
              </div>

              <div>
                <div style={{ fontSize: 21, fontWeight: 800, lineHeight: 1.15, letterSpacing: '-0.02em' }}>
                  Play games with your flatmates
                </div>
                <div style={{ fontSize: 12.5, fontWeight: 600, opacity: 0.82, marginTop: 4 }}>
                  Not just splitting bills - enjoy Tic Tac Toe, Memory Match &amp; more for pure fun!
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span
                  style={{
                    padding: '5px 11px',
                    borderRadius: 999,
                    background: 'rgba(255,255,255,0.68)',
                    fontSize: 12,
                    fontWeight: 700,
                  }}
                >
                  No money • No bets
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('games')}
                  style={{
                    padding: '4px 6px 4px 12px',
                    borderRadius: 999,
                    background: '#141416',
                    color: '#FFFFFF',
                    fontSize: 12.5,
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  Play Games
                  <span className="circle-arrow-btn" style={{ width: 26, height: 26 }}>
                    <ArrowUpRight size={14} />
                  </span>
                </button>
              </div>
            </section>
          </div>
        </div>

        {/* Slide Indicator Dots */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: 6 }}>
          {([0, 1] as const).map((idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setHeroSlide(idx)}
              aria-label={idx === 0 ? 'Show monthly total slide' : 'Show fun games slide'}
              style={{
                width: heroSlide === idx ? 20 : 7,
                height: 6,
                borderRadius: 999,
                background: heroSlide === idx ? 'var(--text-primary)' : 'var(--border-strong)',
                transition: 'width 200ms ease, background 200ms ease',
              }}
            />
          ))}
        </div>
      </div>

      {/* 2-Column Bento Grid: Balance + Today's Menu */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        {/* Balance Card */}
        <button
          type="button"
          onClick={() => onNavigate('settlement')}
          aria-label="Open settlement"
          style={{
            borderRadius: 22,
            padding: 14,
            textAlign: 'left',
            background: isOwe ? '#FFD6DE' : isGet ? '#A7F3B5' : '#C7B9FF',
            color: '#141416',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            minHeight: 128,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span
              style={{
                fontSize: 11.5,
                fontWeight: 800,
                padding: '3px 9px',
                borderRadius: 999,
                background: '#FFFFFF',
                color: '#141416',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              {isGet ? (
                <>
                  <ArrowDownLeft size={12} /> You get
                </>
              ) : isOwe ? (
                <>
                  <ArrowUpRight size={12} /> You owe
                </>
              ) : (
                <>
                  <CheckCircle2 size={12} /> Settled
                </>
              )}
            </span>
            <span className="circle-arrow-btn" style={{ width: 30, height: 30 }}>
              <ArrowUpRight size={15} />
            </span>
          </div>

          <div style={{ marginTop: 10 }}>
            <div className="t-amount-lg tabular" style={{ fontSize: 24, color: '#141416' }}>
              <AnimatedNumber
                valuePaise={Math.abs(balancePaise)}
                currency={currency}
                instant={instantNumbers}
              />
            </div>
            <div style={{ fontSize: 11.5, fontWeight: 600, opacity: 0.8, marginTop: 2 }}>
              {pendingTransfers.length > 0
                ? `${pendingTransfers.length} transfer(s) due`
                : `Paid ${formatMoney(activeSummary?.paidPaise || 0, currency)}`}
            </div>
          </div>
        </button>

        {/* Menu Bento Card */}
        <button
          type="button"
          onClick={() => onNavigate('menu')}
          aria-label="Open weekly menu"
          className="bento-yellow"
          style={{
            borderRadius: 22,
            padding: 14,
            textAlign: 'left',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            minHeight: 128,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span
              style={{
                fontSize: 11.5,
                fontWeight: 800,
                padding: '3px 9px',
                borderRadius: 999,
                background: '#141416',
                color: '#FFFFFF',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <UtensilsCrossed size={11} /> {weekdayKey.toUpperCase()}
            </span>
            <span className="circle-arrow-btn" style={{ width: 30, height: 30 }}>
              <ArrowUpRight size={15} />
            </span>
          </div>

          <div style={{ marginTop: 8 }}>
            <div style={{ fontWeight: 800, fontSize: 15, color: '#141416' }}>
              {metrics.totalMeals > 0
                ? `${formatMoney(metrics.mealRatePaise, currency)}/meal`
                : 'Plan meals'}
            </div>
            <div
              style={{
                fontSize: 11.5,
                fontWeight: 600,
                color: '#2A2510',
                marginTop: 2,
                overflow: 'hidden',
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
              }}
            >
              {todayMenu.lunch || todayMenu.dinner || todayMenu.breakfast || 'Tap to set today’s dishes'}
            </div>
          </div>
        </button>
      </div>

      {/* Color-Blocked Category Tiles (inspired by screenshot 2) */}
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
                    width: 102,
                    height: 98,
                    padding: 12,
                    borderRadius: 20,
                    background: cat.bgLight === '#FF7A45' ? '#FFB68E' : cat.bgLight,
                    color: '#141416',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    textAlign: 'left',
                  }}
                >
                  <div style={{ width: '100%' }}>
                    <div
                      style={{
                        fontSize: 12,
                        fontWeight: 800,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {cat.label}
                    </div>
                    <div className="tabular" style={{ fontSize: 12, fontWeight: 700, opacity: 0.8 }}>
                      {formatMoney(totalPaise, currency)}
                    </div>
                  </div>
                  <span
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: 10,
                      background: 'rgba(255,255,255,0.65)',
                      color: '#141416',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <CategoryIcon category={cat.id} size={16} />
                  </span>
                </button>
              );
            })}
        </div>
      </section>
      </div>

      <div className="home-right-col">
      {/* Recent Expenses or Playful Empty State */}
      <section aria-label="Recent expenses">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <h2 className="t-section" style={{ margin: 0 }}>
            Recent bills
          </h2>
          {monthExpenses.length > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('expenses')}
              style={{
                minHeight: 36,
                padding: '0 10px',
                borderRadius: 999,
                background: 'var(--surface-subtle)',
                fontSize: 12.5,
                fontWeight: 700,
              }}
            >
              See all ({monthExpenses.length})
            </button>
          )}
        </div>

        {last5Expenses.length === 0 ? (
          <div
            className="card"
            style={{
              textAlign: 'center',
              padding: '22px 16px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <MintStickerMascot size={54} />
            <div style={{ fontWeight: 800, fontSize: 16 }}>
              No expenses in {formatMonthLabel(state.month)}
            </div>
            <div className="t-caption" style={{ maxWidth: 260 }}>
              Tap + below to log rent, groceries, or any shared bill in seconds.
            </div>
            <button
              type="button"
              className="btn-pill btn-primary"
              onClick={onOpenAdd}
              style={{ marginTop: 4 }}
            >
              <Plus size={18} /> Add first expense
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {last5Expenses.map((exp) => {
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
                  className="card"
                  onClick={() => onEditExpense(exp)}
                  aria-label={`Edit ${exp.title}, ${formatMoney(exp.amountPaise, currency)}`}
                  style={{
                    width: '100%',
                    minHeight: 64,
                    padding: '10px 12px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    textAlign: 'left',
                  }}
                >
                  <CategoryBadge category={exp.category} meta={catMeta} boxSize={42} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontWeight: 700,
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
                    <div className="tabular" style={{ fontWeight: 800, fontSize: 15.5 }}>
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
      </div>
      </div>
    </div>
  );
};
