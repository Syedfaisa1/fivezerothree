import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';

interface SplashLoadingScreenProps {
  isLoaded: boolean;
  fadingOut?: boolean;
  roomName?: string;
  onComplete?: () => void;
}

type SplashStage = 'coral' | 'squircle' | 'land' | 'idle' | 'glide' | 'settled';

/**
 * 6-stage Framer Motion splash-to-onboarding loader using the PadPay split-house SVG:
 * 0.0s-0.7s: Full-screen #bg-coral with centered #eyes + #mouth and blink
 * 0.7s-1.1s: #bg-coral scales inward (cubic-bezier(0.22, 1, 0.36, 1)) revealing #house-shape
 * 1.1s-1.5s: #bg-coral fades out as #house-shape lands with spring squash-and-stretch
 * 1.5s-2.8s: Loop float (+/-4px), tilt (+/-3deg), and sideways eye glance until isLoaded
 * 2.8s-3.2s: #house-shape glides up and scales to 0.75 as warm gradient fades in
 * 3.2s+: Settled in top header while welcome text & CTA slide up and fade in
 */
export const SplashLoadingScreen: React.FC<SplashLoadingScreenProps> = ({
  isLoaded,
  fadingOut = false,
  roomName,
  onComplete,
}) => {
  const [stage, setStage] = useState<SplashStage>('coral');

  // Stages 1 -> 2 -> 3 -> 4 timeline
  useEffect(() => {
    const t1 = window.setTimeout(() => setStage('squircle'), 700);
    const t2 = window.setTimeout(() => setStage('land'), 1100);
    const t3 = window.setTimeout(() => setStage('idle'), 1500);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, []);

  // Stages 5 -> 6 once idle loop has played and app data is loaded
  useEffect(() => {
    if (!isLoaded || (stage !== 'idle' && stage !== 'land')) return;
    const minLoopDelay = stage === 'land' ? 900 : 500;
    const tGlide = window.setTimeout(() => setStage('glide'), minLoopDelay);
    return () => window.clearTimeout(tGlide);
  }, [isLoaded, stage]);

  useEffect(() => {
    if (stage !== 'glide') return;
    const tSettled = window.setTimeout(() => setStage('settled'), 400);
    return () => window.clearTimeout(tSettled);
  }, [stage]);

  useEffect(() => {
    if (stage !== 'settled' || !onComplete) return;
    const tDone = window.setTimeout(() => onComplete(), 650);
    return () => window.clearTimeout(tDone);
  }, [stage, onComplete]);

  const showSquircle = stage !== 'coral';
  const hideBgCoral = stage === 'land' || stage === 'idle' || stage === 'glide' || stage === 'settled';
  const showHouse = stage !== 'coral';
  const isGlidingOrSettled = stage === 'glide' || stage === 'settled';
  const isSettled = stage === 'settled';

  return (
    <motion.div
      className="splash-overlay"
      role="status"
      aria-label="Loading PadPay"
      initial={{ opacity: 1 }}
      animate={{ opacity: fadingOut ? 0 : 1 }}
      transition={{ duration: 0.28, ease: 'easeOut' }}
      style={{
        background: '#FFFFFF',
        overflow: 'hidden',
      }}
    >
      {/* Stage 5+: Soft warm gradient backdrop fade-in */}
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0 }}
        animate={{ opacity: isGlidingOrSettled ? 1 : 0 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(180deg, #FAF8F5 0%, #FFF4EE 52%, #FFD9C7 100%)',
          pointerEvents: 'none',
        }}
      />

      {/* Stage 1-3: Full-screen #bg-coral -> inward squircle -> fade out */}
      <motion.div
        id="bg-coral"
        aria-hidden="true"
        initial={{
          width: '100%',
          height: '100%',
          borderRadius: 0,
          opacity: 1,
        }}
        animate={{
          width: showSquircle ? 168 : '100%',
          height: showSquircle ? 168 : '100%',
          borderRadius: showSquircle ? 40 : 0,
          opacity: hideBgCoral ? 0 : 1,
        }}
        transition={{
          width: { duration: 0.4, ease: [0.22, 1, 0.36, 1] },
          height: { duration: 0.4, ease: [0.22, 1, 0.36, 1] },
          borderRadius: { duration: 0.4, ease: [0.22, 1, 0.36, 1] },
          opacity: { duration: 0.32, ease: 'easeOut' },
        }}
        style={{
          position: 'absolute',
          background: 'linear-gradient(155deg, #FF7A45 0%, #FF6B35 55%, #F24E1E 100%)',
          pointerEvents: 'none',
          zIndex: 1,
        }}
      />

      {/* Centered Logo Stage -> Glides Upward & Scales to 0.75 */}
      <motion.div
        animate={
          isGlidingOrSettled
            ? { y: -120, scale: 0.75, rotate: 0, scaleX: 0.75, scaleY: 0.75 }
            : stage === 'idle'
            ? {
                y: [0, -4, 0, 4, 0],
                rotate: [0, -3, 0, 3, 0],
                scale: 1,
                scaleX: 1,
                scaleY: 1,
              }
            : stage === 'land'
            ? {
                y: 0,
                rotate: 0,
                scaleX: [1, 1.09, 0.95, 1],
                scaleY: [1, 0.91, 1.05, 1],
              }
            : { y: 0, rotate: 0, scale: 1, scaleX: 1, scaleY: 1 }
        }
        transition={
          isGlidingOrSettled
            ? { duration: 0.4, ease: [0.22, 1, 0.36, 1] }
            : stage === 'idle'
            ? {
                duration: 2.2,
                repeat: Infinity,
                ease: 'easeInOut',
              }
            : stage === 'land'
            ? {
                duration: 0.4,
                type: 'spring',
                stiffness: 360,
                damping: 18,
              }
            : { duration: 0.25 }
        }
        style={{
          position: 'relative',
          zIndex: 2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: 136,
          height: 136,
          transformOrigin: 'center center',
        }}
      >
        <svg
          viewBox="0 0 160 160"
          width="136"
          height="136"
          fill="none"
          aria-hidden="true"
          style={{ overflow: 'visible' }}
        >
          {/* Split-House Mark (#house-shape) */}
          <motion.g
            id="house-shape"
            initial={{ opacity: 0, scale: 0.84 }}
            animate={{
              opacity: showHouse ? 1 : 0,
              scale: showHouse ? 1 : 0.84,
            }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            style={{ transformOrigin: '80px 80px' }}
          >
            {/* Left half (white) */}
            <path
              d="M76 22C72 22 68 23.5 64.5 26.5L22 62C17.5 65.8 15 71.2 15 77V127C15 135.8 22.2 143 31 143H76V22Z"
              fill="#FFFFFF"
              stroke="#FF6B35"
              strokeWidth="4.5"
              strokeLinejoin="round"
            />
            {/* Right half (warm yellow) */}
            <path
              d="M84 22V143H129C137.8 143 145 135.8 145 127V77C145 71.2 142.5 65.8 138 62L95.5 26.5C92 23.5 88 22 84 22Z"
              fill="#FFD447"
              stroke="#FF6B35"
              strokeWidth="4.5"
              strokeLinejoin="round"
            />
          </motion.g>

          {/* Animated Eyes (#eyes): subtle blink in stage 1, sideways glance in idle */}
          <motion.g
            id="eyes"
            animate={
              stage === 'coral'
                ? { scaleY: [1, 1, 0.1, 1, 1], x: 0 }
                : stage === 'idle'
                ? {
                    x: [0, -3.5, -3.5, 3.5, 3.5, 0],
                    scaleY: [1, 1, 1, 0.12, 1, 1],
                  }
                : { x: 0, scaleY: 1 }
            }
            transition={
              stage === 'coral'
                ? { duration: 0.65, times: [0, 0.45, 0.62, 0.78, 1], ease: 'easeInOut' }
                : stage === 'idle'
                ? { duration: 2.2, repeat: Infinity, ease: 'easeInOut' }
                : { duration: 0.2 }
            }
            style={{ transformOrigin: '80px 88px' }}
          >
            <ellipse cx="54" cy="88" rx="8.5" ry="10.5" fill="#141416" />
            <circle cx="51" cy="84" r="2.8" fill="#FFFFFF" />
            <ellipse cx="106" cy="88" rx="8.5" ry="10.5" fill="#141416" />
            <circle cx="103" cy="84" r="2.8" fill="#FFFFFF" />
          </motion.g>

          {/* Smile (#mouth) */}
          <g id="mouth">
            <path
              d="M68 112C73 119 87 119 92 112"
              stroke="#141416"
              strokeWidth="6.5"
              strokeLinecap="round"
            />
          </g>
        </svg>
      </motion.div>

      {/* Stage 6 (3.2s+): Welcome card & primary CTA slide up and fade in */}
      <motion.div
        initial={{ opacity: 0, y: 28 }}
        animate={isSettled ? { opacity: 1, y: 0 } : { opacity: 0, y: 28 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        style={{
          position: 'absolute',
          zIndex: 2,
          bottom: 'max(48px, 12dvh)',
          left: 20,
          right: 20,
          maxWidth: 360,
          margin: '0 auto',
          background: 'rgba(255, 255, 255, 0.92)',
          backdropFilter: 'blur(12px)',
          borderRadius: 26,
          padding: '22px 20px',
          border: '1px solid rgba(20, 20, 22, 0.08)',
          boxShadow: '0 18px 40px rgba(20, 20, 22, 0.08)',
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
          pointerEvents: isSettled ? 'auto' : 'none',
        }}
      >
        <div>
          <h1
            style={{
              margin: 0,
              fontSize: 24,
              fontWeight: 800,
              letterSpacing: '-0.025em',
              color: '#141416',
            }}
          >
            {roomName ? `PadPay - ${roomName}` : 'PadPay'}
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: 13.5, color: '#5E5C56', fontWeight: 500 }}>
            Your flat. Your split. Zero drama.
          </p>
        </div>

        <button
          type="button"
          className="btn-pill btn-primary"
          onClick={onComplete}
          style={{ width: '100%' }}
        >
          Continue <ArrowRight size={16} />
        </button>
      </motion.div>
    </motion.div>
  );
};
