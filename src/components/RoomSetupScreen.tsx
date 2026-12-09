import React, { useState } from 'react';
import { ArrowRight, Plus, Trash2 } from 'lucide-react';
import { createMemberObject, MEMBER_PALETTE } from '../data/defaults';
import { Member } from '../types';
import { MintStickerMascot } from './PlayfulMascot';

interface RoomSetupScreenProps {
  onComplete: (roomName: string, members: Member[]) => void;
}

export const RoomSetupScreen: React.FC<RoomSetupScreenProps> = ({ onComplete }) => {
  const [roomName, setRoomName] = useState('');
  const [rows, setRows] = useState<{ name: string; upiId: string }[]>([
    { name: '', upiId: '' },
    { name: '', upiId: '' },
  ]);
  const [error, setError] = useState('');

  const addRow = () => {
    setRows((prev) => [...prev, { name: '', upiId: '' }]);
  };

  const removeRow = (idx: number) => {
    if (rows.length <= 2) return;
    setRows((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanRoom = roomName.trim();
    const validMembers = rows
      .map((r, i) => ({ ...r, idx: i }))
      .filter((r) => r.name.trim().length > 0);

    if (!cleanRoom) {
      setError('Enter your room or flat name (e.g. Room 503).');
      return;
    }
    if (validMembers.length < 2) {
      setError('Add at least 2 roommates to start splitting expenses.');
      return;
    }

    const built = validMembers.map((r, i) =>
      createMemberObject(r.name, i, i === 0 ? 'admin' : 'member', r.upiId)
    );
    onComplete(cleanRoom, built);
  };

  return (
    <form
      onSubmit={handleSubmit}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
        paddingTop: 4,
      }}
    >
      <div
        className="bento-lavender"
        style={{
          borderRadius: 26,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <div>
          <span
            style={{
              fontSize: 11,
              fontWeight: 800,
              letterSpacing: '0.05em',
              padding: '3px 9px',
              borderRadius: 999,
              background: '#FFFFFF',
              color: '#141416',
            }}
          >
            WELCOME TO PADPAY
          </span>
          <h1 className="t-title" style={{ margin: '8px 0 4px', color: '#141416' }}>
            Set up your flat
          </h1>
          <p style={{ margin: 0, fontSize: 13, color: '#2E2B3D' }}>
            Add your flatmates (you can edit or add more anytime).
          </p>
        </div>
        <MintStickerMascot size={58} />
      </div>

      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span className="t-section">Room / Flat name</span>
          <input
            type="text"
            value={roomName}
            onChange={(e) => {
              setRoomName(e.target.value);
              setError('');
            }}
            placeholder="e.g. Room 503, Flat 2B"
            style={{
              minHeight: 48,
              padding: '0 14px',
              borderRadius: 14,
              border: '1.5px solid var(--border)',
              background: 'var(--surface-subtle)',
              fontSize: 15,
            }}
          />
        </label>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span className="t-section">Roommates ({rows.length})</span>
          <button
            type="button"
            className="btn-sm-pill"
            onClick={addRow}
            style={{ background: '#FFD447', color: '#141416' }}
          >
            <Plus size={15} /> Add roommate
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {rows.map((row, idx) => (
            <div
              key={idx}
              style={{
                padding: 10,
                borderRadius: 16,
                background: 'var(--surface-subtle)',
                borderLeft: `5px solid ${MEMBER_PALETTE[idx % MEMBER_PALETTE.length]}`,
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <input
                  type="text"
                  value={row.name}
                  onChange={(e) => {
                    const val = e.target.value;
                    setRows((prev) =>
                      prev.map((r, i) => (i === idx ? { ...r, name: val } : r))
                    );
                    setError('');
                  }}
                  placeholder={idx === 0 ? 'Your name (Admin)' : `Roommate ${idx + 1} name`}
                  aria-label={`Roommate ${idx + 1} name`}
                  style={{
                    flex: 1,
                    minHeight: 44,
                    padding: '0 12px',
                    borderRadius: 12,
                    border: '1px solid var(--border)',
                    background: 'var(--surface)',
                    fontSize: 14.5,
                  }}
                />
                {rows.length > 2 && (
                  <button
                    type="button"
                    className="icon-btn-48"
                    onClick={() => removeRow(idx)}
                    aria-label={`Remove roommate ${idx + 1}`}
                    style={{ color: 'var(--owe-text)' }}
                  >
                    <Trash2 size={17} />
                  </button>
                )}
              </div>
              <input
                type="text"
                value={row.upiId}
                onChange={(e) => {
                  const val = e.target.value;
                  setRows((prev) =>
                    prev.map((r, i) => (i === idx ? { ...r, upiId: val } : r))
                  );
                }}
                placeholder="UPI ID (optional, for Pay via UPI)"
                aria-label={`Roommate ${idx + 1} UPI ID`}
                style={{
                  minHeight: 38,
                  padding: '0 12px',
                  borderRadius: 12,
                  border: '1px solid var(--border)',
                  background: 'var(--surface)',
                  fontSize: 13,
                }}
              />
            </div>
          ))}
        </div>

        {error && (
          <div
            role="alert"
            className="status-badge badge-owe"
            style={{ whiteSpace: 'normal', padding: '10px 12px', borderRadius: 12 }}
          >
            {error}
          </div>
        )}
      </section>

      <button type="submit" className="btn-pill btn-primary" style={{ width: '100%' }}>
        Start PadPay <ArrowRight size={18} />
      </button>
    </form>
  );
};
