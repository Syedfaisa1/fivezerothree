import React from 'react';
import { CheckCircle2, Download, MoreVertical, PlusSquare, Share, Smartphone } from 'lucide-react';
import { BottomSheet } from './BottomSheet';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export interface InstallGuideSheetProps {
  open: boolean;
  onClose: () => void;
  deferredPrompt: BeforeInstallPromptEvent | null;
  onInstalled: () => void;
}

export interface InstallGuideContentProps {
  deferredPrompt: BeforeInstallPromptEvent | null;
  onInstalled: () => void;
  onDismiss: () => void;
  dismissLabel?: string;
}

export type DevicePlatform = 'ios' | 'android' | 'desktop';

export function detectPlatform(): {
  platform: DevicePlatform;
  isStandalone: boolean;
  isIosNonSafari: boolean;
} {
  if (typeof navigator === 'undefined' || typeof window === 'undefined') {
    return { platform: 'desktop', isStandalone: false, isIosNonSafari: false };
  }
  const ua = navigator.userAgent || '';
  const isIOS =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);
  const isStandalone =
    window.matchMedia?.('(display-mode: standalone)').matches ||
    Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
  const isIosNonSafari = isIOS && /CriOS|FxiOS|EdgiOS|OPiOS|FBAN|FBAV|Instagram/i.test(ua);

  return {
    platform: isIOS ? 'ios' : isAndroid ? 'android' : 'desktop',
    isStandalone,
    isIosNonSafari,
  };
}

export const InstallGuideContent: React.FC<InstallGuideContentProps> = ({
  deferredPrompt,
  onInstalled,
  onDismiss,
  dismissLabel,
}) => {
  const { platform, isStandalone, isIosNonSafari } = detectPlatform();

  const handleNativeInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      onInstalled();
      onDismiss();
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Mini App Header Card */}
      <div
        className="card"
        style={{
          padding: 14,
          borderRadius: 20,
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          background: 'var(--surface-subtle)',
        }}
      >
        <img
          src="/icon.svg"
          alt="PadPay icon"
          width={48}
          height={48}
          style={{ borderRadius: 14, flexShrink: 0 }}
        />
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ fontWeight: 800, fontSize: 16 }}>PadPay</div>
          <div className="t-caption">
            {platform === 'ios'
              ? 'Detected: iPhone / iPad'
              : platform === 'android'
              ? 'Detected: Android'
              : 'Fast, full-screen & offline ready'}
          </div>
        </div>
      </div>

      {isStandalone ? (
        <div className="bento-mint" style={{ borderRadius: 18, textAlign: 'center', padding: 16 }}>
          <CheckCircle2 size={26} style={{ margin: '0 auto 6px' }} />
          <div style={{ fontWeight: 800, fontSize: 15 }}>Already Installed</div>
          <div style={{ fontSize: 12.5, opacity: 0.85, marginTop: 3 }}>
            You&apos;re using the installed PadPay app.
          </div>
        </div>
      ) : platform === 'ios' ? (
        <>
          {isIosNonSafari && (
            <div className="bento-yellow" style={{ borderRadius: 16, padding: '10px 14px', fontSize: 13, fontWeight: 700 }}>
              Open this page in <strong>Safari</strong> first to add it to your Home Screen.
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div
              className="card"
              style={{
                padding: '12px 14px',
                borderRadius: 18,
                display: 'flex',
                alignItems: 'center',
                gap: 12,
              }}
            >
              <span
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 12,
                  background: '#FFD447',
                  color: '#141416',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Share size={18} />
              </span>
              <div>
                <div style={{ fontWeight: 800, fontSize: 14 }}>1. Tap Share</div>
                <div className="t-caption">At the bottom bar of Safari</div>
              </div>
            </div>

            <div
              className="card"
              style={{
                padding: '12px 14px',
                borderRadius: 18,
                display: 'flex',
                alignItems: 'center',
                gap: 12,
              }}
            >
              <span
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 12,
                  background: '#C7B9FF',
                  color: '#141416',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <PlusSquare size={18} />
              </span>
              <div>
                <div style={{ fontWeight: 800, fontSize: 14 }}>2. Add to Home Screen</div>
                <div className="t-caption">Then tap Add at the top right</div>
              </div>
            </div>
          </div>

          <button
            type="button"
            className="btn-pill btn-primary"
            onClick={onDismiss}
            style={{ width: '100%' }}
          >
            {dismissLabel ?? 'Got it'}
          </button>
        </>
      ) : deferredPrompt ? (
        <button
          type="button"
          className="btn-pill btn-primary"
          onClick={handleNativeInstall}
          style={{ width: '100%' }}
        >
          <Download size={18} /> Install App Now
        </button>
      ) : platform === 'android' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div
            className="card"
            style={{
              padding: '12px 14px',
              borderRadius: 18,
              display: 'flex',
              alignItems: 'center',
              gap: 12,
            }}
          >
            <span
              style={{
                width: 36,
                height: 36,
                borderRadius: 12,
                background: '#FFD447',
                color: '#141416',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <MoreVertical size={18} />
            </span>
            <div>
              <div style={{ fontWeight: 800, fontSize: 14 }}>Tap ⋮ Menu → Install app</div>
              <div className="t-caption">At the top-right corner of Chrome</div>
            </div>
          </div>
          <button
            type="button"
            className="btn-pill btn-secondary"
            onClick={onDismiss}
            style={{ width: '100%' }}
          >
            {dismissLabel ?? 'Continue in Browser'}
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div
            className="card"
            style={{
              padding: '12px 14px',
              borderRadius: 18,
              display: 'flex',
              alignItems: 'center',
              gap: 12,
            }}
          >
            <span
              style={{
                width: 36,
                height: 36,
                borderRadius: 12,
                background: '#FFD447',
                color: '#141416',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <Smartphone size={18} />
            </span>
            <div>
              <div style={{ fontWeight: 800, fontSize: 14 }}>Click Install in your browser bar</div>
              <div className="t-caption">Or open PadPay on your phone to install</div>
            </div>
          </div>
          <button
            type="button"
            className="btn-pill btn-secondary"
            onClick={onDismiss}
            style={{ width: '100%' }}
          >
            {dismissLabel ?? 'Close'}
          </button>
        </div>
      )}
    </div>
  );
};

export const InstallGuideSheet: React.FC<InstallGuideSheetProps> = ({
  open,
  onClose,
  deferredPrompt,
  onInstalled,
}) => (
  <BottomSheet
    open={open}
    onClose={onClose}
    title="Install PadPay"
    subtitle="Add to your Home Screen for one-tap access"
  >
    <InstallGuideContent
      deferredPrompt={deferredPrompt}
      onInstalled={onInstalled}
      onDismiss={onClose}
    />
  </BottomSheet>
);
