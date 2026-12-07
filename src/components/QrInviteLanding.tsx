import React from 'react';
import { ArrowRight, Download, QrCode } from 'lucide-react';
import { MascotTrio } from './PlayfulMascot';

interface QrInviteLandingProps {
  isAuthenticated: boolean;
  onDownloadApp: () => void;
  onProceedToJoin: () => void;
  onDismissInvite: () => void;
}

export const QrInviteLanding: React.FC<QrInviteLandingProps> = ({
  isAuthenticated,
  onDownloadApp,
  onProceedToJoin,
  onDismissInvite,
}) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, paddingTop: 12 }}>
      <div
        className="card"
        style={{
          padding: '24px 18px',
          borderRadius: 28,
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <span
          style={{
            fontWeight: 800,
            fontSize: 12,
            letterSpacing: '0.06em',
            padding: '4px 12px',
            borderRadius: 999,
            background: '#FFD447',
            color: '#141416',
          }}
        >
          ROOM INVITE QR
        </span>

        <MascotTrio size={42} />

        <div>
          <h1 className="t-title" style={{ margin: 0, fontSize: 24 }}>
            Join your flat on RoomSplit
          </h1>
          <p className="t-caption" style={{ margin: '6px 0 0', maxWidth: 280 }}>
            New here? Install the app on your home screen first, or join directly below.
          </p>
        </div>
      </div>

      {/* Two Clear Pills: Download App first, Join via ... below */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <button
          type="button"
          className="btn-pill"
          onClick={onDownloadApp}
          style={{
            width: '100%',
            background: '#FFD447',
            color: '#141416',
          }}
        >
          <Download size={18} /> Download App
        </button>

        <button
          type="button"
          className="btn-pill btn-primary"
          onClick={onProceedToJoin}
          style={{ width: '100%' }}
        >
          <QrCode size={18} />
          {isAuthenticated ? 'Join Room via QR' : 'Join via Google / Log In'}
          <ArrowRight size={17} />
        </button>
      </div>

      <div className="card" style={{ padding: 14, textAlign: 'center' }}>
        <div className="t-caption">
          <strong>Already have the app installed?</strong> Open RoomSplit on your phone and tap{' '}
          <strong>Join via QR → Scan QR Code</strong>, or tap{' '}
          <strong>{isAuthenticated ? 'Join Room via QR' : 'Join via Google / Log In'}</strong> above.
        </div>
        <button
          type="button"
          onClick={onDismissInvite}
          style={{
            marginTop: 8,
            fontSize: 12.5,
            fontWeight: 700,
            color: 'var(--text-secondary)',
            textDecoration: 'underline',
          }}
        >
          Cancel invite
        </button>
      </div>
    </div>
  );
};
