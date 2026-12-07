import React, { useState } from 'react';
import { LogOut, ShieldCheck } from 'lucide-react';
import { verifyTotpCode } from '../lib/supabase';

interface MfaGateScreenProps {
  factorId: string;
  userEmail?: string;
  onVerified: () => void;
  onLogout: () => void;
}

export const MfaGateScreen: React.FC<MfaGateScreenProps> = ({
  factorId,
  userEmail,
  onVerified,
  onLogout,
}) => {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = code.replace(/\s+/g, '');
    if (cleaned.length !== 6) {
      setError('Enter the 6-digit code from your Authenticator app.');
      return;
    }
    setBusy(true);
    setError('');
    const { error: err } = await verifyTotpCode(factorId, cleaned);
    setBusy(false);
    if (err) {
      setError(err.message);
    } else {
      onVerified();
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, paddingTop: 10 }}>
      <div className="bento-lavender" style={{ borderRadius: 26 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
          <ShieldCheck size={22} />
          <span style={{ fontWeight: 800, fontSize: 12, letterSpacing: '0.05em' }}>
            2-STEP VERIFICATION
          </span>
        </div>
        <h1 className="t-title" style={{ margin: 0, color: '#141416' }}>
          Authenticator Code
        </h1>
        <p style={{ margin: '6px 0 0', fontSize: 13, color: '#2E2B3D' }}>
          Open Google Authenticator or Authy for {userEmail || 'your account'}.
        </p>
      </div>

      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {error && (
          <div role="alert" className="status-badge badge-owe" style={{ whiteSpace: 'normal', padding: 10 }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/[^0-9]/g, ''))}
            placeholder="000000"
            aria-label="6-digit authenticator code"
            className="tabular"
            style={{
              minHeight: 58,
              padding: '0 16px',
              borderRadius: 16,
              border: '2px solid var(--border)',
              background: 'var(--surface-subtle)',
              fontSize: 28,
              fontWeight: 800,
              letterSpacing: '0.35em',
              textAlign: 'center',
            }}
          />

          <button type="submit" className="btn-pill btn-primary" disabled={busy}>
            <ShieldCheck size={18} /> {busy ? 'Verifying...' : 'Verify & Unlock'}
          </button>
        </form>

        <button
          type="button"
          className="btn-sm-pill btn-secondary"
          onClick={onLogout}
          style={{ color: 'var(--owe-text)', width: '100%' }}
        >
          <LogOut size={15} /> Use a different account
        </button>
      </section>
    </div>
  );
};
