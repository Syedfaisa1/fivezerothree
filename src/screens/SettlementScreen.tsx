import React, { useState } from 'react';
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Copy,
  Lock,
  Smartphone,
} from 'lucide-react';
import { RoomSplitState, SettlementTransfer } from '../types';
import { MonthMetrics } from '../utils/calculations';
import { formatMoney, formatMonthLabel } from '../utils/format';
import { Avatar } from '../components/Avatar';
import { BottomSheet } from '../components/BottomSheet';

interface SettlementScreenProps {
  state: RoomSplitState;
  metrics: MonthMetrics;
  onBack: () => void;
  onToggleTransferPaid: (transferId: string) => void;
  onCloseMonth: () => void;
}

export const SettlementScreen: React.FC<SettlementScreenProps> = ({
  state,
  metrics,
  onBack,
  onToggleTransferPaid,
  onCloseMonth,
}) => {
  const [upiTransfer, setUpiTransfer] = useState<SettlementTransfer | null>(null);
  const [closeSheetOpen, setCloseSheetOpen] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const currency = state.settings.currency;
  const monthLabel = formatMonthLabel(state.month);
  const monthClosed = state.closedMonths.includes(state.month);
  const paidIds = state.paidTransfersByMonth[state.month] || [];

  const activeMember = state.members.find((m) => m.id === state.activeMemberId);
  const adminMember = state.members.find((m) => m.role === 'admin') || state.members[0];
  const activeIsAdmin = activeMember?.role === 'admin';

  const pendingCount = metrics.transfers.filter((t) => !paidIds.includes(t.id)).length;

  const handleCopyUpi = (upiId: string) => {
    navigator.clipboard?.writeText(upiId).catch(() => undefined);
    setCopiedUpi(true);
    window.setTimeout(() => setCopiedUpi(false), 1800);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <header className="sub-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button type="button" className="icon-btn-48" onClick={onBack} aria-label="Back to More">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="t-title" style={{ margin: 0 }}>
              Settlement
            </h1>
            <div className="t-caption">{monthLabel} • Minimum transfers</div>
          </div>
        </div>
        <span
          className={`status-badge ${
            monthClosed || pendingCount === 0 ? 'badge-get' : 'badge-pending'
          }`}
        >
          {monthClosed ? (
            <>
              <Lock size={12} /> Closed
            </>
          ) : pendingCount === 0 ? (
            <>
              <CheckCircle2 size={12} /> Settled
            </>
          ) : (
            <>
              <Clock size={12} /> {pendingCount} pending
            </>
          )}
        </span>
      </header>

      {/* Every Member's Net Balance */}
      <section className="card" aria-label="Member balances" style={{ padding: 14 }}>
        <h2 className="t-section" style={{ margin: '0 0 10px' }}>
          Member balances
        </h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {state.members.map((m) => {
            const bal = metrics.memberSummaries[m.id]?.balancePaise || 0;
            const isGet = bal > 0;
            const isOwe = bal < 0;
            return (
              <div
                key={m.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '6px 0',
                  borderBottom: '1px solid var(--border)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Avatar member={m} size={30} />
                  <span style={{ fontWeight: 600, fontSize: 14.5 }}>{m.name}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span
                    className={`status-badge ${
                      isGet ? 'badge-get' : isOwe ? 'badge-owe' : 'badge-pending'
                    }`}
                  >
                    {isGet ? (
                      <>
                        <ArrowDownLeft size={12} /> Gets
                      </>
                    ) : isOwe ? (
                      <>
                        <ArrowUpRight size={12} /> Owes
                      </>
                    ) : (
                      'Even'
                    )}
                  </span>
                  <span
                    className="tabular"
                    style={{
                      minWidth: 74,
                      textAlign: 'right',
                      fontWeight: 700,
                      color: isGet
                        ? 'var(--get-text)'
                        : isOwe
                        ? 'var(--owe-text)'
                        : 'var(--text-primary)',
                    }}
                  >
                    {formatMoney(bal, currency, true)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Minimum-Transfer List */}
      <section aria-label="Minimum transfers">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <h2 className="t-section" style={{ margin: 0 }}>
            Who pays whom ({metrics.transfers.length})
          </h2>
          <span className="t-caption">Simplified cashflow</span>
        </div>

        {metrics.transfers.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '20px 16px' }}>
            <CheckCircle2 size={24} color="var(--get-text)" style={{ margin: '0 auto 6px' }} />
            <div style={{ fontWeight: 700 }}>All settled for {monthLabel}</div>
            <div className="t-caption">No transfers needed right now.</div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {metrics.transfers.map((tr) => {
              const fromM = state.members.find((m) => m.id === tr.from);
              const toM = state.members.find((m) => m.id === tr.to);
              if (!fromM || !toM) return null;
              const isPaid = paidIds.includes(tr.id);

              return (
                <div
                  key={tr.id}
                  style={{
                    padding: 16,
                    borderRadius: 22,
                    background: isPaid ? '#A7F3B5' : '#C7B9FF',
                    color: '#141416',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Avatar member={fromM} size={32} />
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 14, fontWeight: 600 }}>
                        <span>{fromM.name}</span>
                        <ArrowRight size={14} color="var(--text-secondary)" aria-hidden="true" />
                        <span>{toM.name}</span>
                      </div>
                      <Avatar member={toM} size={32} />
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div className="tabular" style={{ fontSize: 18, fontWeight: 700 }}>
                        {formatMoney(tr.amountPaise, currency)}
                      </div>
                      <span
                        className={`status-badge ${isPaid ? 'badge-get' : 'badge-pending'}`}
                        style={{ marginTop: 2 }}
                      >
                        {isPaid ? (
                          <>
                            <CheckCircle2 size={11} /> Paid
                          </>
                        ) : (
                          <>
                            <Clock size={11} /> Pending
                          </>
                        )}
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      type="button"
                      className="btn-pill"
                      style={{
                        flex: 1,
                        minHeight: 48,
                        fontSize: 14,
                        background: '#141416',
                        color: '#FFFFFF',
                      }}
                      onClick={() => setUpiTransfer(tr)}
                    >
                      <Smartphone size={16} /> Pay via UPI
                    </button>
                    <button
                      type="button"
                      className="btn-pill"
                      style={{
                        flex: 1,
                        minHeight: 48,
                        fontSize: 14,
                        background: '#FFFFFF',
                        color: '#141416',
                      }}
                      onClick={() => onToggleTransferPaid(tr.id)}
                    >
                      <CheckCircle2 size={16} /> {isPaid ? 'Unmark paid' : 'Mark as paid'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Close Month (Admin) */}
      <button
        type="button"
        className="btn-pill btn-secondary"
        disabled={!activeIsAdmin}
        style={{
          width: '100%',
          borderColor: 'var(--primary)',
          color: 'var(--primary-text)',
          opacity: activeIsAdmin ? 1 : 0.6,
        }}
        onClick={() => setCloseSheetOpen(true)}
      >
        <Lock size={17} />
        {monthClosed
          ? `Reopen ${monthLabel} (Admin)`
          : activeIsAdmin
          ? 'Close month (Admin)'
          : `Only Admin (${adminMember?.name || 'Admin'}) can close month`}
      </button>

      {/* Pay via UPI Sheet */}
      <BottomSheet
        open={Boolean(upiTransfer)}
        onClose={() => setUpiTransfer(null)}
        title="Pay via UPI"
        subtitle={
          upiTransfer
            ? `${state.members.find((m) => m.id === upiTransfer.from)?.name || ''} → ${
                state.members.find((m) => m.id === upiTransfer.to)?.name || ''
              }`
            : ''
        }
      >
        {upiTransfer && (() => {
          const toMember = state.members.find((m) => m.id === upiTransfer.to);
          const upi = toMember?.upiId || '';
          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div
                style={{
                  padding: 16,
                  borderRadius: 16,
                  background: 'var(--surface-subtle)',
                  textAlign: 'center',
                }}
              >
                <div className="t-caption">Transfer amount</div>
                <div className="t-amount-xl tabular" style={{ color: 'var(--primary-text)', marginTop: 4 }}>
                  {formatMoney(upiTransfer.amountPaise, currency)}
                </div>
                {upi ? (
                  <div
                    style={{
                      marginTop: 10,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '6px 12px',
                      borderRadius: 999,
                      background: 'var(--surface)',
                      border: '1px solid var(--border)',
                      fontSize: 13,
                      fontWeight: 600,
                    }}
                  >
                    <span>{upi}</span>
                    <button
                      type="button"
                      onClick={() => handleCopyUpi(upi)}
                      aria-label="Copy UPI ID"
                      style={{ color: 'var(--primary-text)', display: 'inline-flex' }}
                    >
                      <Copy size={14} />
                    </button>
                  </div>
                ) : (
                  <div className="t-caption" style={{ marginTop: 8 }}>
                    Add {toMember?.name}&apos;s UPI ID in Members to pay directly.
                  </div>
                )}
                {copiedUpi && (
                  <div className="t-caption" style={{ color: 'var(--get-text)', marginTop: 4 }}>
                    UPI ID copied!
                  </div>
                )}
              </div>

              {upi && (
                <a
                  href={`upi://pay?pa=${encodeURIComponent(upi)}&pn=${encodeURIComponent(
                    toMember?.name || ''
                  )}&am=${(upiTransfer.amountPaise / 100).toFixed(0)}&cu=INR&tn=${encodeURIComponent(
                    `${state.room.name} ${monthLabel}`
                  )}`}
                  className="btn-pill btn-primary"
                  style={{ textDecoration: 'none' }}
                >
                  <Smartphone size={18} /> Open UPI App (GPay / PhonePe)
                </a>
              )}

              <button
                type="button"
                className="btn-pill btn-secondary"
                onClick={() => {
                  if (!paidIds.includes(upiTransfer.id)) {
                    onToggleTransferPaid(upiTransfer.id);
                  }
                  setUpiTransfer(null);
                }}
              >
                <CheckCircle2 size={18} /> Mark this transfer as paid
              </button>
            </div>
          );
        })()}
      </BottomSheet>

      {/* Close Month Admin Confirmation Sheet */}
      <BottomSheet
        open={closeSheetOpen}
        onClose={() => setCloseSheetOpen(false)}
        title={monthClosed ? `Reopen ${monthLabel}?` : `Close ${monthLabel}?`}
        subtitle={`Admin action (${adminMember?.name || 'Admin'})`}
      >
        <p className="t-body" style={{ margin: 0, color: 'var(--text-secondary)' }}>
          {monthClosed
            ? `Reopening unlocks ${monthLabel} expenses for editing.`
            : `Closing locks ${monthLabel} (${formatMoney(
                metrics.totalSpendPaise,
                currency
              )}) as read-only.`}
        </p>
        <button
          type="button"
          className="btn-pill btn-primary"
          onClick={() => {
            onCloseMonth();
            setCloseSheetOpen(false);
          }}
        >
          <Lock size={17} /> {monthClosed ? 'Confirm Reopen' : 'Confirm Close Month'}
        </button>
      </BottomSheet>
    </div>
  );
};
