import React, { useState } from 'react';
import { ArrowRight, Plus, Trash2, Users } from 'lucide-react';
import { createMemberObject } from '../data/defaults';
import { Member } from '../types';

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
        gap: 16,
        paddingTop: 8,
      }}
    >
      <div className="card-hero">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
          <Users size={20} />
          <span style={{ fontWeight: 700, fontSize: 13 }}>WELCOME TO ROOMSPLIT</span>
        </div>
        <h1 className="t-title" style={{ margin: 0, color: '#FFFFFF' }}>
          Set up your flat
        </h1>
        <p style={{ margin: '6px 0 0', fontSize: 13.5, color: 'rgba(255,255,255,0.9)' }}>
          Enter your room name and roommates. You can add, edit, or remove anyone later.
        </p>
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
              borderRadius: 12,
              border: '1px solid var(--border)',
              background: 'var(--surface-subtle)',
              fontSize: 15,
            }}
          />
        </label>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span className="t-section">Roommates ({rows.length})</span>
          <button
            type="button"
            className="btn-sm-pill btn-secondary"
            onClick={addRow}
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
                borderRadius: 12,
                background: 'var(--surface-subtle)',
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
                    borderRadius: 10,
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
                  borderRadius: 10,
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
            style={{
              padding: '8px 12px',
              borderRadius: 10,
              background: 'var(--owe-bg)',
              color: 'var(--owe-text)',
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            {error}
          </div>
        )}
      </section>

      <button type="submit" className="btn-pill btn-primary" style={{ width: '100%' }}>
        Start RoomSplit <ArrowRight size={18} />
      </button>
    </form>
  );
};
