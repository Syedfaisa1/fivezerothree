import React, { useState } from 'react';
import { KeyRound, LogIn, Mail, Plus, Users } from 'lucide-react';
import { signInWithGoogle, signInWithMagicLink } from '../lib/supabase';
import { RoomSetupScreen } from './RoomSetupScreen';
import { Member } from '../types';

interface AuthRoomGateProps {
  mode: 'auth' | 'room';
  userEmail?: string;
  onCreateRoom: (roomName: string, members: Member[]) => Promise<string | null>;
  onJoinRoom: (inviteCode: string, memberName: string, upiId: string) => Promise<string | null>;
}

export const AuthRoomGate: React.FC<AuthRoomGateProps> = ({
  mode,
  userEmail,
  onCreateRoom,
  onJoinRoom,
}) => {
  const [email, setEmail] = useState('');
  const [authStatus, setAuthStatus] = useState('');
  const [tab, setTab] = useState<'create' | 'join'>('create');
  const [inviteCode, setInviteCode] = useState('');
  const [myName, setMyName] = useState('');
  const [myUpi, setMyUpi] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (mode === 'auth') {
    const handleGoogle = async () => {
      setError('');
      const { error: err } = await signInWithGoogle();
      if (err) setError(err.message);
    };

    const handleMagic = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!email.trim()) return;
      setBusy(true);
      setError('');
      const { error: err } = await signInWithMagicLink(email.trim());
      setBusy(false);
      if (err) setError(err.message);
      else setAuthStatus(`Magic link sent to ${email.trim()}. Check your inbox and tap the link.`);
    };

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16, paddingTop: 12 }}>
        <div className="card-hero">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <Users size={20} />
            <span style={{ fontWeight: 700, fontSize: 13 }}>ROOMSPLIT</span>
          </div>
          <h1 className="t-title" style={{ margin: 0, color: '#FFFFFF' }}>
            Sign in to your flat
          </h1>
          <p style={{ margin: '6px 0 0', fontSize: 13.5, color: 'rgba(255,255,255,0.9)' }}>
            All roommates sync in real time over Supabase PostgreSQL.
          </p>
        </div>

        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <button type="button" className="btn-pill btn-primary" onClick={handleGoogle}>
            <LogIn size={18} /> Continue with Google
          </button>

          <div className="t-caption" style={{ textAlign: 'center' }}>
            or sign in with email magic link
          </div>

          <form onSubmit={handleMagic} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              aria-label="Email address"
              style={{
                minHeight: 48,
                padding: '0 14px',
                borderRadius: 12,
                border: '1px solid var(--border)',
                background: 'var(--surface-subtle)',
              }}
            />
            <button type="submit" className="btn-pill btn-secondary" disabled={busy}>
              <Mail size={17} /> {busy ? 'Sending...' : 'Send Magic Link'}
            </button>
          </form>

          {authStatus && (
            <div className="status-badge badge-get" style={{ whiteSpace: 'normal', padding: 10 }}>
              {authStatus}
            </div>
          )}
          {error && (
            <div className="status-badge badge-owe" style={{ whiteSpace: 'normal', padding: 10 }}>
              {error}
            </div>
          )}
        </section>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {userEmail && (
        <div className="t-caption" style={{ textAlign: 'center' }}>
          Signed in as <strong>{userEmail}</strong>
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
