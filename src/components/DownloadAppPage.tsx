import React, { useEffect } from 'react';
import { ArrowRight, QrCode, Receipt, ShieldCheck } from 'lucide-react';
import {
  BeforeInstallPromptEvent,
  InstallGuideContent,
  detectPlatform,
} from './InstallGuideSheet';

interface DownloadAppPageProps {
  deferredPrompt: BeforeInstallPromptEvent | null;
  onInstalled: () => void;
  onContinueToApp: () => void;
}

export const DownloadAppPage: React.FC<DownloadAppPageProps> = ({
  deferredPrompt,
  onInstalled,
  onContinueToApp,
}) => {
  const { isStandalone } = detectPlatform();

  // If an iOS Home Screen bookmark was saved from /download, launch straight into the app.
  useEffect(() => {
    if (isStandalone) {
      onContinueToApp();
    }
  }, [isStandalone, onContinueToApp]);

  return (
    <div
      style={{
        minHeight: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        padding: '20px 16px',
        maxWidth: 440,
        margin: '0 auto',
        gap: 14,
      }}
    >
      {/* Hero Card */}
      <div
        className="card"
        style={{
          padding: '24px 20px 20px',
          borderRadius: 28,
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 10,
        }}
      >
        <span
          style={{
            display: 'inline-block',
            padding: '4px 12px',
            borderRadius: 999,
            background: '#FFD447',
            color: '#141416',
            fontWeight: 800,
            fontSize: 11,
            letterSpacing: '0.08em',
          }}
        >
          PADPAY
        </span>

        <img
          src="/icon.svg"
          alt="PadPay logo"
          width={72}
          height={72}
          style={{
            borderRadius: 22,
            marginTop: 4,
            boxShadow: '0 10px 24px rgba(0, 0, 0, 0.08)',
          }}
        />

        <div>
          <h1 style={{ fontSize: 24, fontWeight: 800, margin: 0, letterSpacing: '-0.02em' }}>
            Get PadPay
          </h1>
          <p className="t-caption" style={{ marginTop: 4, fontSize: 13.5 }}>
            Your flat. Your split. Zero drama.
          </p>
        </div>

        {/* Compact feature pills */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: 6,
            marginTop: 4,
          }}
        >
          <span
            className="bento-mint"
            style={{
              padding: '5px 10px',
              borderRadius: 999,
              fontSize: 11.5,
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <Receipt size={13} /> Split Bills
          </span>
          <span
            className="bento-lavender"
            style={{
              padding: '5px 10px',
              borderRadius: 999,
              fontSize: 11.5,
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <QrCode size={13} /> QR Room Join
          </span>
          <span
            className="bento-yellow"
            style={{
              padding: '5px 10px',
              borderRadius: 999,
              fontSize: 11.5,
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <ShieldCheck size={13} /> Offline Ready
          </span>
        </div>
      </div>

      {/* Install Card */}
      <div
        className="card"
        style={{
          padding: 16,
          borderRadius: 26,
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        <InstallGuideContent
          deferredPrompt={deferredPrompt}
          onInstalled={() => {
            onInstalled();
            onContinueToApp();
          }}
          onDismiss={onContinueToApp}
          dismissLabel="Open PadPay in Browser"
        />

        {deferredPrompt && (
          <button
            type="button"
            className="btn-pill btn-secondary"
            onClick={onContinueToApp}
            style={{ width: '100%' }}
          >
            Open PadPay in Browser <ArrowRight size={16} />
          </button>
        )}
      </div>
    </div>
  );
};
