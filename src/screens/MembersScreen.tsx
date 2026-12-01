import React, { useState } from 'react';
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { Member, MemberId, RoomSplitState } from '../types';
import { MonthMetrics } from '../utils/calculations';
import { formatMoney, formatMonthLabel } from '../utils/format';
import { Avatar } from '../components/Avatar';
import { BottomSheet } from '../components/BottomSheet';

interface MembersScreenProps {
  state: RoomSplitState;
  metrics: MonthMetrics;
  onBack: () => void;
  onSelectActiveMember: (memberId: MemberId) => void;
  onAddMember: (name: string, upiId: string) => void;
  onUpdateMember: (memberId: MemberId, name: string, upiId: string) => void;
  onRemoveMember: (memberId: MemberId) => void;
}

export const MembersScreen: React.FC<MembersScreenProps> = ({
  state,
  metrics,
  onBack,
  onSelectActiveMember,
  onAddMember,
  onUpdateMember,
  onRemoveMember,
}) => {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [nameInput, setNameInput] = useState('');
  const [upiInput, setUpiInput] = useState('');
  const currency = state.settings.currency;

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
        <button type="button" className="btn-sm-pill btn-primary" onClick={openAdd}>
          <Plus size={15} /> Add
        </button>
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
                borderLeft: `4px solid ${m.color}`,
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
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ fontWeight: 700, fontSize: 16 }}>{m.name}</span>
                      {m.role === 'admin' && (
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 700,
                            padding: '2px 8px',
                            borderRadius: 999,
                            background: 'var(--primary-soft)',
                            color: 'var(--primary-text)',
                          }}
                        >
                          Admin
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
                  borderRadius: 12,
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
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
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
                  <button
                    type="button"
                    onClick={() => onSelectActiveMember(m.id)}
                    style={{
                      minHeight: 34,
                      padding: '4px 10px',
                      borderRadius: 999,
                      fontSize: 12,
                      fontWeight: 600,
                      background: isActive ? 'var(--primary)' : 'var(--surface)',
                      color: isActive ? '#FFFFFF' : 'var(--text-primary)',
                      border: '1px solid var(--border)',
                    }}
                  >
                    {isActive ? 'Active' : 'View as'}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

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
    </div>
  );
};
