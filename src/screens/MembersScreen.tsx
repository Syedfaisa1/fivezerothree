import React, { useState } from 'react';
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  Copy,
  Pencil,
  Plus,
  QrCode,
  RefreshCw,
  Share2,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { Member, MemberId, RoomSplitState } from '../types';
import { MonthMetrics } from '../utils/calculations';
import { formatMoney, formatMonthLabel } from '../utils/format';
import { Avatar } from '../components/Avatar';
import { BottomSheet } from '../components/BottomSheet';
import { QrCodeBox } from '../components/QrCodeBox';

interface MembersScreenProps {
  state: RoomSplitState;
  metrics: MonthMetrics;
  onBack: () => void;
  onSelectActiveMember: (memberId: MemberId) => void;
  onAddMember: (name: string, upiId: string) => void;
  onUpdateMember: (memberId: MemberId, name: string, upiId: string) => void;
  onRemoveMember: (memberId: MemberId) => void;
  onRegenerateQr: (memberId: MemberId) => Promise<void>;
  onNotify: (msg: string) => void;
}

export const MembersScreen: React.FC<MembersScreenProps> = ({
  state,
  metrics,
  onBack,
  onSelectActiveMember,
  onAddMember,
  onUpdateMember,
  onRemoveMember,
  onRegenerateQr,
  onNotify,
}) => {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [qrMemberId, setQrMemberId] = useState<MemberId | null>(null);
  const [qrTab, setQrTab] = useState<'download' | 'room' | null>(null);
  const [nameInput, setNameInput] = useState('');
  const [upiInput, setUpiInput] = useState('');
  const [regenBusy, setRegenBusy] = useState(false);

  const currency = state.settings.currency;
  const activeMember = state.members.find((m) => m.id === state.activeMemberId);
  const isAdmin = activeMember?.role === 'admin';
  const qrMember = state.members.find((m) => m.id === qrMemberId) || null;

  const openAdd = () => {
    setEditingMember(null);
    setNameInput('');
    setUpiInput('');
    setSheetOpen(true);
  };

  const openEdit = (m: Member) => {
    setEditingMember(m);
    setNameInput(m.name);
    setUpiInput(m.upiId);
    setSheetOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim()) return;
    if (editingMember) {
      onUpdateMember(editingMember.id, nameInput.trim(), upiInput.trim());
    } else {
      onAddMember(nameInput.trim(), upiInput.trim());
    }
    setSheetOpen(false);
  };

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const installLink = origin ? `${origin}/?install=1` : '';
  const qrLink = qrMember?.claimToken && origin
    ? `${origin}/?claim=${encodeURIComponent(qrMember.claimToken)}`
    : '';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <header className="sub-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button type="button" className="icon-btn-48" onClick={onBack} aria-label="Back to More">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="t-title" style={{ margin: 0 }}>
              Roommates ({state.members.length})
            </h1>
            <div className="t-caption">
              {formatMonthLabel(state.month)} • {state.room.name}
            </div>
          </div>
        </div>
        {isAdmin && (
          <button type="button" className="btn-sm-pill btn-primary" onClick={openAdd}>
            <Plus size={15} /> Add
          </button>
        )}
      </header>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {state.members.map((m) => {
          const sum = metrics.memberSummaries[m.id] || {
            paidPaise: 0,
            sharePaise: 0,
            balancePaise: 0,
            meals: 0,
          };
          const isGet = sum.balancePaise > 0;
          const isOwe = sum.balancePaise < 0;
          const isActive = state.activeMemberId === m.id;

          return (
            <div
              key={m.id}
              className="card"
              style={{
                borderLeft: `5px solid ${m.color}`,
                padding: 14,
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Avatar member={m} size={40} />
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: 700, fontSize: 16 }}>{m.name}</span>
                      {m.role === 'admin' ? (
                        <span
                          style={{
                            fontSize: 10.5,
                            fontWeight: 800,
                            padding: '2px 8px',
                            borderRadius: 999,
                            background: '#FFD447',
                            color: '#141416',
                          }}
                        >
                          Admin
                        </span>
                      ) : m.claimed ? (
                        <span
                          style={{
                            fontSize: 10.5,
                            fontWeight: 800,
                            padding: '2px 8px',
                            borderRadius: 999,
                            background: '#A7F3B5',
                            color: '#141416',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 3,
                          }}
                        >
                          <ShieldCheck size={11} /> Connected
                        </span>
                      ) : (
                        <span
                          style={{
                            fontSize: 10.5,
                            fontWeight: 800,
                            padding: '2px 8px',
                            borderRadius: 999,
                            background: 'var(--pending-bg)',
                            color: 'var(--pending-text)',
                          }}
                        >
                          Pending QR
                        </span>
                      )}
                    </div>
                    <div className="t-caption">
                      Meals: <strong>{sum.meals}</strong>
                      {m.upiId ? ` • ${m.upiId}` : ''}
                    </div>
                  </div>
                </div>

                <span
                  className={`status-badge tabular ${
                    isGet ? 'badge-get' : isOwe ? 'badge-owe' : 'badge-pending'
                  }`}
                >
                  {isGet ? (
                    <>
                      <ArrowDownLeft size={13} /> Gets {formatMoney(sum.balancePaise, currency)}
                    </>
                  ) : isOwe ? (
                    <>
                      <ArrowUpRight size={13} /> Owes {formatMoney(Math.abs(sum.balancePaise), currency)}
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={13} /> Settled
                    </>
                  )}
                </span>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr auto',
                  gap: 8,
                  padding: '8px 10px',
                  borderRadius: 14,
                  background: 'var(--surface-subtle)',
                  alignItems: 'center',
                }}
              >
                <div>
                  <div className="t-caption">Paid</div>
                  <div className="tabular" style={{ fontWeight: 700, fontSize: 14 }}>
                    {formatMoney(sum.paidPaise, currency)}
                  </div>
                </div>
                <div>
                  <div className="t-caption">Share</div>
                  <div className="tabular" style={{ fontWeight: 700, fontSize: 14 }}>
                    {formatMoney(sum.sharePaise, currency)}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  {isAdmin && m.role !== 'admin' && (
                    <button
                      type="button"
                      onClick={() => {
                        setQrTab(null);
                        setQrMemberId(m.id);
                      }}
                      aria-label={`QR access for ${m.name}`}
                      style={{
                        minHeight: 34,
                        padding: '0 10px',
                        borderRadius: 999,
                        background: '#FFD447',
                        color: '#141416',
                        fontSize: 12,
                        fontWeight: 800,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                      }}
                    >
                      <QrCode size={13} /> QR
                    </button>
                  )}
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => openEdit(m)}
                      aria-label={`Edit ${m.name}`}
                      style={{
                        minWidth: 34,
                        minHeight: 34,
                        borderRadius: 999,
                        background: 'var(--surface)',
                        border: '1px solid var(--border)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Pencil size={14} />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onSelectActiveMember(m.id)}
                    style={{
                      minHeight: 34,
                      padding: '4px 10px',
                      borderRadius: 999,
                      fontSize: 12,
                      fontWeight: 700,
                      background: isActive ? 'var(--primary)' : 'var(--surface)',
                      color: isActive ? 'var(--on-primary)' : 'var(--text-primary)',
                      border: '1px solid var(--border)',
                    }}
                  >
                    {isActive ? 'Active' : 'View'}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add / Edit Member Sheet */}
      <BottomSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={editingMember ? `Edit ${editingMember.name}` : 'Add roommate'}
      >
        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <input
            type="text"
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            placeholder="Roommate name"
            aria-label="Roommate name"
            style={{
              minHeight: 48,
              padding: '0 14px',
              borderRadius: 12,
              border: '1px solid var(--border)',
              background: 'var(--surface-subtle)',
              fontSize: 15,
            }}
          />
          <input
            type="text"
            value={upiInput}
            onChange={(e) => setUpiInput(e.target.value)}
            placeholder="UPI ID (optional, e.g. name@okicici)"
            aria-label="Roommate UPI ID"
            style={{
              minHeight: 48,
              padding: '0 14px',
              borderRadius: 12,
              border: '1px solid var(--border)',
              background: 'var(--surface-subtle)',
              fontSize: 15,
            }}
          />
          <button type="submit" className="btn-pill btn-primary">
            {editingMember ? 'Save Changes' : 'Add Roommate'}
          </button>
          {editingMember && editingMember.role !== 'admin' && state.members.length > 2 && (
            <button
              type="button"
              className="btn-pill btn-secondary"
              style={{ color: 'var(--owe-text)' }}
              onClick={() => {
                onRemoveMember(editingMember.id);
                setSheetOpen(false);
              }}
            >
              <Trash2 size={16} /> Remove {editingMember.name}
            </button>
          )}
        </form>
      </BottomSheet>

      {/* Per-Member QR Invite & Revoke Sheet */}
      <BottomSheet
        open={Boolean(qrMember)}
        onClose={() => setQrMemberId(null)}
        title={qrMember ? `${qrMember.name}'s Room QR` : 'Roommate QR'}
        subtitle={
          qrMember?.claimed
            ? 'Already connected — revoke to generate a new single-use QR'
            : 'Single-use secure QR — expires automatically once scanned & claimed'
        }
      >
        {qrMember && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {/* Two Pills: only show QR code after the admin taps a pill */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <button
                type="button"
                className="btn-sm-pill"
                onClick={() => setQrTab((prev) => (prev === 'download' ? null : 'download'))}
                aria-pressed={qrTab === 'download'}
                style={{
                  width: '100%',
                  minHeight: 42,
                  background: qrTab === 'download' ? '#FFD447' : 'var(--surface-subtle)',
                  color: qrTab === 'download' ? '#141416' : 'var(--text-primary)',
                  border: qrTab === 'download' ? '2px solid #141416' : '1px solid var(--border)',
                }}
              >
                <QrCode size={15} /> 1. Download App QR Code
              </button>

              <button
                type="button"
                className="btn-sm-pill"
                onClick={() => setQrTab((prev) => (prev === 'room' ? null : 'room'))}
                aria-pressed={qrTab === 'room'}
                style={{
                  width: '100%',
                  minHeight: 42,
                  background: qrTab === 'room' ? '#141416' : 'var(--surface-subtle)',
                  color: qrTab === 'room' ? '#FFFFFF' : 'var(--text-primary)',
                  border: qrTab === 'room' ? '2px solid #141416' : '1px solid var(--border)',
                }}
              >
                <QrCode size={15} /> 2. Join {qrMember.name}&apos;s Room QR
              </button>
            </div>

            {qrTab === 'download' && (
              <>
                <div className="t-caption" style={{ textAlign: 'center' }}>
                  Ask {qrMember.name} to scan this QR to open &amp; download RoomSplit on their phone.
                </div>
                <QrCodeBox value={installLink} size={175} label="Download RoomSplit App QR" />
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    className="btn-pill btn-secondary"
                    style={{ flex: 1 }}
                    onClick={() => {
                      navigator.clipboard?.writeText(installLink).catch(() => undefined);
                      onNotify('Copied app download link');
                    }}
                  >
                    <Copy size={16} /> Copy App Link
                  </button>
                  <button
                    type="button"
                    className="btn-pill btn-primary"
                    style={{ flex: 1 }}
                    onClick={() => {
                      const msg = `Install RoomSplit on your phone first:\n${installLink}`;
                      window.open(
                        `https://wa.me/?text=${encodeURIComponent(msg)}`,
                        '_blank',
                        'noopener,noreferrer'
                      );
                    }}
                  >
                    <Share2 size={16} /> WhatsApp
                  </button>
                </div>
              </>
            )}

            {qrTab === 'room' && (
              qrMember.claimed ? (
                <div className="bento-mint" style={{ borderRadius: 18, textAlign: 'center' }}>
                  <ShieldCheck size={28} style={{ margin: '0 auto 6px' }} />
                  <div style={{ fontWeight: 800, fontSize: 15 }}>
                    {qrMember.name} is already connected
                  </div>
                  <div style={{ fontSize: 12.5, opacity: 0.85, marginTop: 4 }}>
                    Their previous QR code has been invalidated for security.
                  </div>
                </div>
              ) : !qrMember.claimToken ? (
                <div className="bento-yellow" style={{ borderRadius: 18, textAlign: 'center' }}>
                  <QrCode size={28} style={{ margin: '0 auto 6px' }} />
                  <div style={{ fontWeight: 800, fontSize: 15 }}>
                    No QR generated for {qrMember.name} yet
                  </div>
                  <div style={{ fontSize: 12.5, opacity: 0.85, marginTop: 4 }}>
                    Tap below to generate their single-use invite QR.
                  </div>
                </div>
              ) : (
                <>
                  <div className="t-caption" style={{ textAlign: 'center' }}>
                    Existing user? Open RoomSplit → <strong>Join via QR</strong> and scan this.
                  </div>
                  <QrCodeBox value={qrLink} size={175} label={`Invite QR for ${qrMember.name}`} />

                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      type="button"
                      className="btn-pill btn-secondary"
                      style={{ flex: 1 }}
                      onClick={() => {
                        navigator.clipboard?.writeText(qrLink).catch(() => undefined);
                        onNotify(`Copied invite link for ${qrMember.name}`);
                      }}
                    >
                      <Copy size={16} /> Copy Link
                    </button>
                    <button
                      type="button"
                      className="btn-pill btn-primary"
                      style={{ flex: 1 }}
                      onClick={() => {
                        const msg = `Join *${state.room.name}* on RoomSplit as *${qrMember.name}*:\n${qrLink}`;
                        window.open(
                          `https://wa.me/?text=${encodeURIComponent(msg)}`,
                          '_blank',
                          'noopener,noreferrer'
                        );
                      }}
                    >
                      <Share2 size={16} /> WhatsApp
                    </button>
                  </div>
                </>
              )
            )}

            {qrTab === 'room' && (
              <button
                type="button"
                className="btn-pill btn-secondary"
                disabled={regenBusy}
                style={{ color: 'var(--owe-text)' }}
                onClick={async () => {
                  setRegenBusy(true);
                  await onRegenerateQr(qrMember.id);
                  setRegenBusy(false);
                }}
              >
                <RefreshCw size={16} />{' '}
                {regenBusy
                  ? 'Generating...'
                  : qrMember.claimed
                  ? 'Revoke Access & Generate New QR'
                  : 'Regenerate New QR'}
              </button>
            )}
          </div>
        )}
      </BottomSheet>
    </div>
  );
};
