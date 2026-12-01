import React from 'react';
import { Download, Share, Smartphone } from 'lucide-react';
import { BottomSheet } from './BottomSheet';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface InstallGuideSheetProps {
  open: boolean;
  onClose: () => void;
  deferredPrompt: BeforeInstallPromptEvent | null;
  onInstalled: () => void;
}

export const InstallGuideSheet: React.FC<InstallGuideSheetProps> = ({
  open,
  onClose,
  deferredPrompt,
  onInstalled,
}) => {
  const handleNativeInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      onInstalled();
      onClose();
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Install RoomSplit on Phone"
      subtitle="Works full-screen like a native app & offline"
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {deferredPrompt && (
          <button
            type="button"
            className="btn-pill btn-primary"
            onClick={handleNativeInstall}
            style={{ width: '100%' }}
          >
            <Download size={18} /> Install App Now
          </button>
        )}

        <div className="card" style={{ padding: 12, background: 'var(--surface-subtle)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, marginBottom: 4 }}>
            <Smartphone size={16} color="var(--primary-text)" />
            Android (Chrome)
          </div>
          <ol className="t-caption" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.55 }}>
            <li>Open your deployed HTTPS link (e.g. Cloudflare Pages / Vercel) in Chrome.</li>
            <li>Tap the <strong>⋮ menu</strong> at top-right → <strong>Install app</strong> (or <strong>Add to Home screen</strong>).</li>
            <li>Confirm <strong>Install</strong> — it opens full-screen without browser bars.</li>
          </ol>
        </div>

        <div className="card" style={{ padding: 12, background: 'var(--surface-subtle)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, marginBottom: 4 }}>
            <Share size={16} color="var(--primary-text)" />
            iPhone / iPad (Safari)
          </div>
          <ol className="t-caption" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.55 }}>
            <li>Open the deployed HTTPS link in <strong>Safari</strong> (required on iOS).</li>
            <li>Tap the <strong>Share</strong> icon (square with upward arrow) at the bottom.</li>
            <li>Scroll down and tap <strong>Add to Home Screen</strong> → <strong>Add</strong>.</li>
          </ol>
        </div>

        <div className="t-caption" style={{ textAlign: 'center' }}>
          Note: Mobile browsers require an <strong>HTTPS</strong> URL (like Cloudflare Pages or Vercel) to install PWAs — plain `http://192.168.x.x` on Wi-Fi won&apos;t show the install prompt.
        </div>
      </div>
    </BottomSheet>
  );
};
