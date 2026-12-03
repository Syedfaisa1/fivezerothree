import React, { useState } from 'react';
import { KeyRound, LogOut, Plus } from 'lucide-react';
import { LocalAccount } from '../lib/localAuth';
import { Member } from '../types';
import { AuthPages, AuthView } from './AuthPages';
import { RoomSetupScreen } from './RoomSetupScreen';

interface AuthRoomGateProps {
  mode: 'auth' | 'room';
  authInitialView?: AuthView;
  userEmail?: string;
  onLocalAuthenticated: (user: LocalAccount) => void;
  onPasswordUpdated?: () => void;
  onLogout?: () => void;
  onCreateRoom: (roomName: string, members: Member[]) => Promise<string | null>;
  onJoinRoom: (inviteCode: string, memberName: string, upiId: string) => Promise<string | null>;
}

export const AuthRoomGate: React.FC<AuthRoomGateProps> = ({
  mode,
  authInitialView = 'login',
  userEmail,
  onLocalAuthenticated,
  onPasswordUpdated,
  onLogout,
  onCreateRoom,
  onJoinRoom,
}) => {
  const [tab, setTab] = useState<'create' | 'join'>('create');
  const [inviteCode, setInviteCode] = useState('');
  const [myName, setMyName] = useState('');
  const [myUpi, setMyUpi] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (mode === 'auth') {
    return (
      <AuthPages
        initialView={authInitialView}
        onLocalAuthenticated={onLocalAuthenticated}
        onPasswordUpdated={onPasswordUpdated}
      />
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {userEmail && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            padding: '8px 12px',
            borderRadius: 12,
            background: 'var(--surface)',
            border: '1px solid var(--border)',
          }}
        >
          <span className="t-caption" style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
            Signed in as <strong>{userEmail}</strong>
          </span>
          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="btn-sm-pill btn-secondary"
              style={{ minHeight: 34, fontSize: 12, color: 'var(--owe-text)', flexShrink: 0 }}
            >
              <LogOut size={13} /> Log out
            </button>
          )}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        <button
          type="button"
          className={`btn-sm-pill ${tab === 'create' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => {
            setTab('create');
            setError('');
          }}
        >
          <Plus size={15} /> Create Room
        </button>
        <button
          type="button"
          className={`btn-sm-pill ${tab === 'join' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => {
            setTab('join');
            setError('');
          }}
        >
          <KeyRound size={15} /> Join with Code
        </button>
      </div>

      {error && (
        <div className="status-badge badge-owe" style={{ whiteSpace: 'normal', padding: 10 }}>
          {error}
        </div>
      )}

      {tab === 'create' ? (
        <RoomSetupScreen
          onComplete={async (roomName, members) => {
            setError('');
            const err = await onCreateRoom(roomName, members);
            if (err) setError(err);
          }}
        />
      ) : (
        <form
          className="card"
          style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
          onSubmit={async (e) => {
            e.preventDefault();
            if (!inviteCode.trim() || !myName.trim()) {
              setError('Enter invite code and your name.');
              return;
            }
            setBusy(true);
            setError('');
            const err = await onJoinRoom(inviteCode.trim(), myName.trim(), myUpi.trim());
            setBusy(false);
            if (err) setError(err);
          }}
        >
          <h2 className="t-section" style={{ margin: 0 }}>
            Join your roommates&apos; flat
          </h2>
          <input
            type="text"
            value={inviteCode}
            onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
            placeholder="Invite code (e.g. FLAT-9K2M)"
            aria-label="Invite code"
            style={{
              minHeight: 48,
              padding: '0 14px',
              borderRadius: 12,
              border: '1px solid var(--border)',
              background: 'var(--surface-subtle)',
              fontWeight: 700,
              letterSpacing: '0.04em',
            }}
          />
          <input
            type="text"
            value={myName}
            onChange={(e) => setMyName(e.target.value)}
            placeholder="Your name"
            aria-label="Your name"
            style={{
              minHeight: 48,
              padding: '0 14px',
              borderRadius: 12,
              border: '1px solid var(--border)',
              background: 'var(--surface-subtle)',
            }}
          />
          <input
            type="text"
            value={myUpi}
            onChange={(e) => setMyUpi(e.target.value)}
            placeholder="Your UPI ID (optional)"
            aria-label="Your UPI ID"
            style={{
              minHeight: 44,
              padding: '0 14px',
              borderRadius: 12,
              border: '1px solid var(--border)',
              background: 'var(--surface-subtle)',
            }}
          />
          <button type="submit" className="btn-pill btn-primary" disabled={busy}>
            {busy ? 'Joining...' : 'Join Room'}
          </button>
        </form>
      )}
    </div>
  );
};
