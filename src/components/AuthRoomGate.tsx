import React, { useEffect, useState } from 'react';
import { Camera, KeyRound, LogOut, Plus, QrCode } from 'lucide-react';
import { LocalAccount } from '../lib/localAuth';
import { ClaimPreview, previewClaimTokenInSupabase } from '../lib/roomSync';
import { Member } from '../types';
import { AuthPages, AuthView } from './AuthPages';
import { QrScannerModal } from './QrScannerModal';
import { RoomSetupScreen } from './RoomSetupScreen';

interface AuthRoomGateProps {
  mode: 'auth' | 'room';
  authInitialView?: AuthView;
  userEmail?: string;
  pendingClaimToken?: string | null;
  onLocalAuthenticated: (user: LocalAccount) => void;
  onPasswordUpdated?: () => void;
  onLogout?: () => void;
  onCreateRoom: (roomName: string, members: Member[]) => Promise<string | null>;
  onJoinRoom: (inviteCode: string, memberName: string, upiId: string) => Promise<string | null>;
  onClaimByToken: (token: string) => Promise<string | null>;
  onDetectedClaimToken?: (token: string) => void;
  onSaveInviteName?: (name: string) => void;
}

export function extractClaimDetails(raw: string): {
  token: string;
  roomName?: string;
  memberName?: string;
} | null {
  const trimmed = raw.trim();
  try {
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      const url = new URL(trimmed);
      const c = url.searchParams.get('claim');
      if (c) {
        return {
          token: c.trim(),
          roomName: url.searchParams.get('rn')?.trim() || undefined,
          memberName: url.searchParams.get('mn')?.trim() || undefined,
        };
      }
    }
  } catch {
    // Fall through
  }
  if (trimmed.includes('claim=')) {
    const part = trimmed.split('claim=')[1]?.split('&')[0];
    if (part) return { token: decodeURIComponent(part).trim() };
  }
  if (/^[a-f0-9]{16,64}$/i.test(trimmed)) {
    return { token: trimmed };
  }
  return null;
}

export function extractClaimToken(raw: string): string | null {
  return extractClaimDetails(raw)?.token || null;
}

export const AuthRoomGate: React.FC<AuthRoomGateProps> = ({
  mode,
  authInitialView = 'login',
  userEmail,
  pendingClaimToken,
  onLocalAuthenticated,
  onPasswordUpdated,
  onLogout,
  onCreateRoom,
  onJoinRoom,
  onClaimByToken,
  onDetectedClaimToken,
  onSaveInviteName,
}) => {
  const [tab, setTab] = useState<'create' | 'join'>(pendingClaimToken ? 'join' : 'create');
  const [scannerOpen, setScannerOpen] = useState(false);
  const [claimInput, setClaimInput] = useState(pendingClaimToken || '');
  const readCachedHint = (token: string): ClaimPreview | null => {
    if (!token) return null;
    try {
      const raw = sessionStorage.getItem(`roomsplit-claim-hint:${token}`);
      if (raw) {
        const parsed = JSON.parse(raw) as { roomName?: string; memberName?: string };
        if (parsed.roomName || parsed.memberName) {
          return { valid: true, roomName: parsed.roomName, memberName: parsed.memberName };
        }
      }
    } catch {
      // Ignore
    }
    return null;
  };

  const [invitePreview, setInvitePreview] = useState<ClaimPreview | null>(() =>
    readCachedHint((pendingClaimToken || '').trim())
  );
  const [inviteCode, setInviteCode] = useState('');
  const [myName, setMyName] = useState('');
  const [myUpi, setMyUpi] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const tokenToPreview = (pendingClaimToken || claimInput || '').trim();
    if (!tokenToPreview) {
      setInvitePreview(null);
      return;
    }
    const cached = readCachedHint(tokenToPreview);
    if (cached) {
      setInvitePreview(cached);
    }
    let cancelled = false;
    previewClaimTokenInSupabase(tokenToPreview).then((res) => {
      if (!cancelled && res.valid) {
        setInvitePreview(res);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [pendingClaimToken, claimInput]);

  if (mode === 'auth') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {pendingClaimToken && (
          <div className="bento-yellow" style={{ padding: '10px 14px', borderRadius: 16 }}>
            <div style={{ fontWeight: 800, fontSize: 13 }}>
              {invitePreview?.claimed
                ? 'This QR invite was already claimed. Ask your admin for a new QR.'
                : `QR invite${invitePreview?.roomName ? ` for ${invitePreview.roomName}` : ''} detected! Confirm your name and set a password below.`}
            </div>
          </div>
        )}
        {error && (
          <div
            style={{
              padding: '10px 14px',
              borderRadius: 14,
              background: 'var(--owe-bg)',
              color: 'var(--owe-text)',
              fontSize: 13,
              fontWeight: 700,
            }}
          >
            {error}
          </div>
        )}
        <AuthPages
          initialView={authInitialView}
          inviteContext={
            pendingClaimToken
              ? {
                  roomName: invitePreview?.roomName,
                  memberName: invitePreview?.memberName,
                }
              : null
          }
          onSaveInviteName={onSaveInviteName}
          onLocalAuthenticated={onLocalAuthenticated}
          onPasswordUpdated={onPasswordUpdated}
          onOpenQrScanner={() => {
            setError('');
            setScannerOpen(true);
          }}
        />
        <QrScannerModal
          open={scannerOpen}
          onClose={() => setScannerOpen(false)}
          onScanned={(rawText) => {
            const details = extractClaimDetails(rawText);
            if (!details) {
              setError("That QR doesn't look like a RoomSplit room invite. Ask your Admin for their Room QR.");
              return;
            }
            setError('');
            try {
              if (details.roomName || details.memberName) {
                sessionStorage.setItem(
                  `roomsplit-claim-hint:${details.token}`,
                  JSON.stringify({ roomName: details.roomName, memberName: details.memberName })
                );
              }
            } catch {
              // Ignore
            }
            if (details.roomName || details.memberName) {
              setInvitePreview({
                valid: true,
                roomName: details.roomName,
                memberName: details.memberName,
              });
            }
            setClaimInput(details.token);
            onDetectedClaimToken?.(details.token);
          }}
        />
      </div>
    );
  }

  const handleQrResult = async (rawText: string) => {
    setError('');
    const token = extractClaimToken(rawText);
    if (token) {
      setClaimInput(token);
      setBusy(true);
      const err = await onClaimByToken(token);
      setBusy(false);
      if (err) setError(err);
    } else {
      setInviteCode(rawText.toUpperCase().trim());
    }
  };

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
            borderRadius: 14,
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
          <QrCode size={15} /> Join via QR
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
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {/* Primary: Scan QR Code */}
          <div className="bento-yellow" style={{ borderRadius: 22 }}>
            <div style={{ fontWeight: 800, fontSize: 16, marginBottom: 4 }}>
              Have a roommate QR?
            </div>
            <div style={{ fontSize: 12.5, fontWeight: 600, opacity: 0.85, marginBottom: 12 }}>
              Scan the QR on your admin&apos;s phone to connect straight to your profile.
            </div>
            <button
              type="button"
              className="btn-pill"
              onClick={() => setScannerOpen(true)}
              style={{ width: '100%', background: '#141416', color: '#FFFFFF' }}
            >
              <Camera size={18} /> Scan QR Code
            </button>
          </div>

          {/* Claim via Token or Link */}
          <form
            className="card"
            style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
            onSubmit={async (e) => {
              e.preventDefault();
              const token = extractClaimToken(claimInput);
              if (!token) {
                setError('Paste a valid QR invite token or link.');
                return;
              }
              setBusy(true);
              setError('');
              const err = await onClaimByToken(token);
              setBusy(false);
              if (err) setError(err);
            }}
          >
            <div className="t-section">Or paste QR token / link</div>
            <div style={{ display: 'flex', gap: 6 }}>
              <input
                type="text"
                value={claimInput}
                onChange={(e) => setClaimInput(e.target.value)}
                placeholder="Paste QR token or link"
                aria-label="QR invite token"
                style={{
                  flex: 1,
                  minHeight: 44,
                  padding: '0 12px',
                  borderRadius: 12,
                  border: '1.5px solid var(--border)',
                  background: 'var(--surface-subtle)',
                  fontSize: 13.5,
                }}
              />
              <button type="submit" className="btn-sm-pill btn-primary" disabled={busy}>
                Claim
              </button>
            </div>
          </form>

          {/* Fallback: Manual Room Invite Code */}
          <form
            className="card"
            style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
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
            <div className="t-section" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <KeyRound size={15} /> Or join by room code
            </div>
            <input
              type="text"
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
              placeholder="Room code (e.g. R503-9K2M)"
              aria-label="Invite code"
              style={{
                minHeight: 44,
                padding: '0 12px',
                borderRadius: 12,
                border: '1.5px solid var(--border)',
                background: 'var(--surface-subtle)',
                fontWeight: 700,
              }}
            />
            <input
              type="text"
              value={myName}
              onChange={(e) => setMyName(e.target.value)}
              placeholder="Your name"
              aria-label="Your name"
              style={{
                minHeight: 44,
                padding: '0 12px',
                borderRadius: 12,
                border: '1.5px solid var(--border)',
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
                minHeight: 42,
                padding: '0 12px',
                borderRadius: 12,
                border: '1.5px solid var(--border)',
                background: 'var(--surface-subtle)',
              }}
            />
            <button type="submit" className="btn-pill btn-secondary" disabled={busy}>
              {busy ? 'Joining...' : 'Join Room'}
            </button>
          </form>
        </div>
      )}

      <QrScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScanned={handleQrResult}
      />
    </div>
  );
};
