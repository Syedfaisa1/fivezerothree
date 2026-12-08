import React from 'react';
import { Home, ReceiptText, Sparkles } from 'lucide-react';

interface SplashLoadingScreenProps {
  fadingOut?: boolean;
  roomName?: string;
}

/**
 * Playful room-and-friends splash screen shown while the app boots.
 */
export const SplashLoadingScreen: React.FC<SplashLoadingScreenProps> = ({
  fadingOut = false,
  roomName,
}) => {
  return (
    <div
      className={`splash-overlay ${fadingOut ? 'is-fading' : ''}`}
      role="status"
      aria-label="Loading RoomSplit"
    >
      {/* Cozy ambient room glows */}
      <div
        className="splash-glow"
        style={{ width: 180, height: 180, top: '12%', left: '-40px', background: '#FF6B35' }}
        aria-hidden="true"
      />
      <div
        className="splash-glow"
        style={{
          width: 190,
          height: 190,
          bottom: '14%',
          right: '-45px',
          background: '#8B7CF6',
          animationDelay: '1.1s',
        }}
        aria-hidden="true"
      />

      <div
        style={{
          position: 'relative',
          zIndex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 18,
          width: '100%',
        }}
      >
        {/* Room badge */}
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '6px 12px',
            borderRadius: 999,
            background: '#FFD447',
            color: '#141416',
            fontSize: 11.5,
            fontWeight: 800,
            letterSpacing: '0.03em',
          }}
        >
          <Home size={13} strokeWidth={2.5} />
          <span>{roomName ? roomName.toUpperCase() : 'ROOM • FRIENDS • SPLIT'}</span>
        </div>

        {/* Staggered hopping roommate buddies */}
        <div
          style={{ display: 'inline-flex', alignItems: 'flex-end', gap: 12, marginTop: 2 }}
          aria-hidden="true"
        >
          <span className="splash-buddy">
            <svg width="52" height="52" viewBox="0 0 64 64" fill="none">
              <path
                d="M18 18C22 10 32 10 35 16C40 10 51 13 51 23C58 27 56 39 49 43C48 52 38 55 32 51C25 56 14 52 14 43C7 38 8 24 18 18Z"
                fill="#FF6B35"
              />
              <path d="M23 30C24 27 27 27 28 30" stroke="#141416" strokeWidth="2.8" strokeLinecap="round" />
              <path d="M36 30C37 27 40 27 41 30" stroke="#141416" strokeWidth="2.8" strokeLinecap="round" />
              <path d="M28 36C30 39 34 39 36 36" stroke="#141416" strokeWidth="2.6" strokeLinecap="round" />
            </svg>
          </span>

          <span className="splash-buddy splash-buddy-2">
            <svg width="56" height="56" viewBox="0 0 64 64" fill="none">
              <rect x="10" y="14" width="24" height="24" rx="12" fill="#8B7CF6" />
              <rect x="30" y="14" width="24" height="24" rx="12" fill="#8B7CF6" />
              <rect x="10" y="30" width="24" height="24" rx="12" fill="#8B7CF6" />
              <rect x="30" y="30" width="24" height="24" rx="12" fill="#8B7CF6" />
              <circle cx="25" cy="31" r="2.6" fill="#141416" />
              <circle cx="39" cy="31" r="2.6" fill="#141416" />
              <path d="M29 36C31 38 33 38 35 36" stroke="#141416" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
          </span>

          <span className="splash-buddy splash-buddy-3">
            <svg width="52" height="52" viewBox="0 0 64 64" fill="none">
              <circle cx="32" cy="32" r="21" fill="#FFD447" />
              <circle cx="32" cy="11" r="5" fill="#FFD447" />
              <circle cx="32" cy="53" r="5" fill="#FFD447" />
              <circle cx="11" cy="32" r="5" fill="#FFD447" />
              <circle cx="53" cy="32" r="5" fill="#FFD447" />
              <circle cx="17" cy="17" r="5" fill="#FFD447" />
              <circle cx="47" cy="17" r="5" fill="#FFD447" />
              <circle cx="17" cy="47" r="5" fill="#FFD447" />
              <circle cx="47" cy="47" r="5" fill="#FFD447" />
              <path d="M21 29L25 32L21 35" stroke="#141416" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M43 29L39 32L43 35" stroke="#141416" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M28 38C30 40 34 40 36 38" stroke="#141416" strokeWidth="2.4" strokeLinecap="round" />
            </svg>
          </span>
        </div>

        {/* Title & tagline */}
        <div style={{ textAlign: 'center' }}>
          <h1
            style={{
              margin: 0,
              fontSize: 30,
              fontWeight: 800,
              letterSpacing: '-0.03em',
              lineHeight: 1.1,
            }}
          >
            RoomSplit
          </h1>
          <p
            style={{
              margin: '6px 0 0',
              fontSize: 13.5,
              color: 'var(--text-secondary)',
              fontWeight: 500,
            }}
          >
            Your flat. Your friends. Zero drama.
          </p>
        </div>

        {/* Animated bill-splitting card */}
        <div className="splash-split-card" aria-hidden="true">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: 12,
              fontWeight: 700,
              color: 'var(--text-secondary)',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <ReceiptText size={14} /> Flat Bills
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--text-primary)' }}>
              <Sparkles size={13} /> Equal Split
            </span>
          </div>

          <div style={{ display: 'flex', gap: 7 }}>
            <div className="splash-share-chip" style={{ background: '#FF6B35', color: '#FFFFFF' }}>
              Rent • 1/3
            </div>
            <div className="splash-share-chip splash-share-chip-2" style={{ background: '#C4B5FD' }}>
              Food • 1/3
            </div>
            <div className="splash-share-chip splash-share-chip-3" style={{ background: '#FFD447' }}>
              Wi-Fi • 1/3
            </div>
          </div>
        </div>

        {/* Smooth loading progress */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, marginTop: 2 }}>
          <div className="splash-progress-track">
            <div className="splash-progress-bar" />
          </div>
          <span className="t-caption" style={{ fontWeight: 600 }}>
            Opening your room...
          </span>
        </div>
      </div>
    </div>
  );
};
