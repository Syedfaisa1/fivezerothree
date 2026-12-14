import React, { useEffect, useRef, useState } from 'react';
import { RefreshCw, X } from 'lucide-react';
import { registerSW } from 'virtual:pwa-register';

/**
 * Prompts the user when a newly deployed PWA version is waiting to activate,
 * so friends never need to uninstall/reinstall and never lose unsaved input.
 */
export const PwaUpdatePrompt: React.FC = () => {
  const [needRefresh, setNeedRefresh] = useState(false);
  const [updating, setUpdating] = useState(false);
  const updateFnRef = useRef<((reloadPage?: boolean) => Promise<void>) | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

    let intervalId: number | undefined;

    const updateSW = registerSW({
      immediate: true,
      onNeedRefresh() {
        setNeedRefresh(true);
      },
      onRegisteredSW(_swUrl, registration) {
        if (!registration) return;
        if (registration.waiting) {
          setNeedRefresh(true);
        }
        const check = () => {
          if (navigator.onLine) {
            void registration.update();
          }
        };
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') {
            check();
          }
        });
        intervalId = window.setInterval(check, 15 * 60 * 1000);
      },
    });

    updateFnRef.current = updateSW;

    return () => {
      if (intervalId !== undefined) window.clearInterval(intervalId);
    };
  }, []);

  if (!needRefresh) return null;

  const handleUpdate = async () => {
    if (!updateFnRef.current || updating) return;
    setUpdating(true);
    try {
      await updateFnRef.current(true);
    } catch {
      window.location.reload();
    }
  };

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: 'fixed',
        top: 'calc(14px + env(safe-area-inset-top, 0px))',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 1200,
        width: 'min(92vw, 400px)',
        background: 'var(--surface)',
        color: 'var(--text-primary)',
        border: '1px solid var(--border-strong)',
        borderRadius: 20,
        padding: '12px 14px',
        boxShadow: '0 16px 40px rgba(20, 20, 22, 0.18)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 10,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
        <div
          style={{
            width: 36,
            height: 36,
            borderRadius: 12,
            background: '#FFD447',
            color: '#141416',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <RefreshCw size={18} />
        </div>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 800, fontSize: 13.5, lineHeight: 1.25 }}>
            New update available
          </div>
          <div className="t-caption" style={{ fontSize: 11.5 }}>
            Tap update for the latest PadPay
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
        <button
          type="button"
          className="btn-sm-pill btn-primary"
          disabled={updating}
          onClick={handleUpdate}
          style={{ minHeight: 34, padding: '0 12px', fontSize: 12.5 }}
        >
          {updating ? 'Updating...' : 'Update'}
        </button>
        <button
          type="button"
          onClick={() => setNeedRefresh(false)}
          aria-label="Dismiss update prompt"
          style={{
            width: 30,
            height: 30,
            borderRadius: 999,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--text-secondary)',
          }}
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
};
