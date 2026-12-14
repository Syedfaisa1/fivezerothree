import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, QrCode, Sparkles, UtensilsCrossed, Zap } from 'lucide-react';

interface OnboardingCarouselProps {
  onGetStarted: () => void;
  onLogin: () => void;
  isPostAuth?: boolean;
}

interface SlideDef {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  renderArt: () => React.ReactNode;
}

const SLIDES: SlideDef[] = [
  {
    id: 'split',
    eyebrow: 'BILLS & RENT',
    title: 'Split bills, not friendships',
    subtitle:
      'Log rent, groceries, and utilities in seconds, and everyone sees their exact share with zero awkward math.',
    renderArt: () => (
      <div
        style={{
          position: 'relative',
          width: 280,
          height: 250,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
        aria-hidden="true"
      >
        {/* Ambient soft glow */}
        <div
          style={{
            position: 'absolute',
            width: 210,
            height: 210,
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(139,124,246,0.28), rgba(255,107,53,0.12), transparent 72%)',
          }}
        />

        {/* Geometric striped semicircle + sparkles (Boom Bayah / Bento inspired) */}
        <svg
          className="onb-float-slow"
          width="96"
          height="96"
          viewBox="0 0 96 96"
          style={{ position: 'absolute', top: 6, right: 10 }}
        >
          <defs>
            <pattern id="onb-stripes" width="6" height="6" patternUnits="userSpaceOnUse">
              <rect width="3" height="6" fill="#8B7CF6" />
            </pattern>
          </defs>
          <path d="M12 68 A36 36 0 0 1 84 68 Z" fill="url(#onb-stripes)" />
          <path d="M52 14 L56 24 L66 28 L56 32 L52 42 L48 32 L38 28 L48 24 Z" fill="#FFD447" />
        </svg>

        {/* Sculpted purple quarter-circle Bento card */}
        <div
          className="onb-float-slow"
          style={{
            position: 'absolute',
            top: 20,
            left: 12,
            width: 128,
            height: 110,
            background: '#8B7CF6',
            color: '#FFFFFF',
            borderRadius: '26px 26px 26px 70px',
            padding: 14,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            boxShadow: '0 14px 28px rgba(139, 124, 246, 0.28)',
          }}
        >
          <span style={{ fontSize: 11, fontWeight: 700, opacity: 0.9 }}>Monthly Rent</span>
          <span style={{ fontSize: 20, fontWeight: 800, letterSpacing: '-0.02em' }}>₹12,000</span>
        </div>

        {/* Peeking mascot + orange hero split card */}
        <div
          className="onb-float"
          style={{
            position: 'relative',
            marginTop: 58,
            width: 210,
            background: '#FF6B35',
            color: '#FFFFFF',
            borderRadius: 26,
            padding: '16px 18px',
            boxShadow: '0 18px 34px rgba(255, 107, 53, 0.28)',
            transform: 'rotate(-2deg)',
          }}
        >
          {/* Cute peeking eyes on top */}
          <svg
            width="64"
            height="34"
            viewBox="0 0 64 34"
            style={{ position: 'absolute', top: -22, right: 18 }}
          >
            <path d="M4 34 C4 14 18 4 32 4 C46 4 60 14 60 34 Z" fill="#FF6B35" />
            <ellipse cx="23" cy="22" rx="7" ry="8.5" fill="#FFFFFF" />
            <ellipse cx="41" cy="22" rx="7" ry="8.5" fill="#FFFFFF" />
            <circle cx="22" cy="22" r="4" fill="#141416" />
            <circle cx="40" cy="22" r="4" fill="#141416" />
          </svg>

          <div style={{ fontSize: 11.5, fontWeight: 700, opacity: 0.9 }}>Split 3 ways</div>
          <div style={{ fontSize: 25, fontWeight: 800, letterSpacing: '-0.03em', marginTop: 2 }}>
            ₹4,000 <span style={{ fontSize: 12, fontWeight: 600 }}>/ each</span>
          </div>
          <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>
            <span
              style={{
                background: '#FFD447',
                color: '#141416',
                fontSize: 10.5,
                fontWeight: 800,
                padding: '4px 9px',
                borderRadius: 999,
              }}
            >
              Auto-balanced
            </span>
          </div>
        </div>

        {/* Floating mint badge */}
        <div
          className="onb-float"
          style={{
            position: 'absolute',
            bottom: 8,
            right: 12,
            background: '#A7F3B5',
            color: '#141416',
            fontSize: 11.5,
            fontWeight: 800,
            padding: '7px 12px',
            borderRadius: 999,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            boxShadow: '0 8px 18px rgba(20, 20, 22, 0.1)',
          }}
        >
          <Check size={13} strokeWidth={3} /> Zero drama
        </div>
      </div>
    ),
  },
  {
    id: 'meals',
    eyebrow: 'MEALS & DAILY LOGS',
    title: 'Meals & expenses, sorted',
    subtitle:
      'Track daily plates, guest meals, and shared kitchen bills together in one playful hub.',
    renderArt: () => (
      <div
        style={{
          position: 'relative',
          width: 280,
          height: 250,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
        aria-hidden="true"
      >
        {/* Mini phone outline inspired by Readly */}
        <div
          style={{
            width: 178,
            height: 214,
            borderRadius: 30,
            border: '2.5px solid var(--border-strong)',
            background: 'var(--surface)',
            padding: 14,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            boxShadow: '0 16px 34px rgba(20, 20, 22, 0.08)',
          }}
        >
          <div
            style={{
              width: 44,
              height: 6,
              borderRadius: 999,
              background: 'var(--border-strong)',
              alignSelf: 'center',
            }}
          />

          {/* Tactile arcade/bento blocks */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <div
              className="onb-float"
              style={{
                background: '#FFD447',
                color: '#141416',
                borderRadius: 16,
                padding: '10px 8px',
                fontWeight: 800,
                fontSize: 11.5,
              }}
            >
              <UtensilsCrossed size={14} style={{ marginBottom: 4 }} />
              <div>Meals ×2</div>
            </div>
            <div
              className="onb-float-slow"
              style={{
                background: '#8B7CF6',
                color: '#FFFFFF',
                borderRadius: 16,
                padding: '10px 8px',
                fontWeight: 800,
                fontSize: 11.5,
              }}
            >
              <div>Wi-Fi</div>
              <div style={{ fontSize: 13, marginTop: 4 }}>₹899</div>
            </div>
            <div
              className="onb-float-slow"
              style={{
                gridColumn: '1 / -1',
                background: '#FF6B35',
                color: '#FFFFFF',
                borderRadius: 16,
                padding: '10px 12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontWeight: 800,
                fontSize: 12,
              }}
            >
              <span>Groceries</span>
              <span>₹640</span>
            </div>
          </div>

          <div
            style={{
              background: 'var(--surface-subtle)',
              borderRadius: 999,
              padding: '6px 10px',
              fontSize: 10.5,
              fontWeight: 700,
              textAlign: 'center',
              color: 'var(--text-secondary)',
            }}
          >
            Auto-split by meal count
          </div>
        </div>

        {/* Floating accent star */}
        <div
          className="onb-spark"
          style={{
            position: 'absolute',
            top: 22,
            right: 22,
            width: 38,
            height: 38,
            borderRadius: 14,
            background: '#A7F3B5',
            color: '#141416',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 8px 18px rgba(20, 20, 22, 0.1)',
          }}
        >
          <Sparkles size={18} />
        </div>
      </div>
    ),
  },
  {
    id: 'settle',
    eyebrow: 'QR JOIN & SETTLE',
    title: 'Scan QR, join & settle',
    subtitle:
      'Roommates scan one single-use QR to join securely, then settle balances in a single tap.',
    renderArt: () => (
      <div
        style={{
          position: 'relative',
          width: 280,
          height: 250,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
        aria-hidden="true"
      >
        {/* Orbiting ambient ring */}
        <div
          style={{
            position: 'absolute',
            width: 220,
            height: 220,
            borderRadius: '50%',
            border: '1.5px dashed var(--border-strong)',
          }}
        />

        {/* Orbiting buddy 1 (top-left) */}
        <div
          className="onb-float"
          style={{
            position: 'absolute',
            top: 14,
            left: 26,
            width: 52,
            height: 52,
            borderRadius: 18,
            background: '#FF6B35',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 10px 22px rgba(255, 107, 53, 0.26)',
          }}
        >
          <svg width="34" height="34" viewBox="0 0 64 64" fill="none">
            <path d="M22 28C23 24 27 24 28 28" stroke="#141416" strokeWidth="4" strokeLinecap="round" />
            <path d="M36 28C37 24 41 24 42 28" stroke="#141416" strokeWidth="4" strokeLinecap="round" />
            <path d="M26 38C29 42 35 42 38 38" stroke="#141416" strokeWidth="4" strokeLinecap="round" />
          </svg>
        </div>

        {/* Orbiting buddy 2 (top-right) */}
        <div
          className="onb-float-slow"
          style={{
            position: 'absolute',
            top: 22,
            right: 22,
            width: 50,
            height: 50,
            borderRadius: 999,
            background: '#8B7CF6',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 10px 22px rgba(139, 124, 246, 0.28)',
          }}
        >
          <svg width="32" height="32" viewBox="0 0 64 64" fill="none">
            <circle cx="24" cy="29" r="3.6" fill="#141416" />
            <circle cx="40" cy="29" r="3.6" fill="#141416" />
            <path d="M26 39C29 42 35 42 38 39" stroke="#141416" strokeWidth="3.8" strokeLinecap="round" />
          </svg>
        </div>

        {/* Orbiting buddy 3 (bottom-left) */}
        <div
          className="onb-float-slow"
          style={{
            position: 'absolute',
            bottom: 18,
            left: 30,
            width: 48,
            height: 48,
            borderRadius: 16,
            background: '#FFD447',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 10px 20px rgba(255, 212, 71, 0.32)',
          }}
        >
          <svg width="30" height="30" viewBox="0 0 64 64" fill="none">
            <circle cx="24" cy="29" r="3.5" fill="#141416" />
            <circle cx="40" cy="29" r="3.5" fill="#141416" />
            <path d="M26 39C29 42 35 42 38 39" stroke="#141416" strokeWidth="3.8" strokeLinecap="round" />
          </svg>
        </div>

        {/* Crisp settlement card (Readly Refer/Earn inspired) */}
        <div
          style={{
            position: 'relative',
            zIndex: 1,
            width: 232,
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 22,
            padding: '14px 16px',
            boxShadow: '0 16px 36px rgba(20, 20, 22, 0.12)',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <div>
              <div style={{ fontSize: 13.5, fontWeight: 800 }}>All Settled Up</div>
              <div className="t-caption">3 roommates connected</div>
            </div>
            <div
              style={{
                width: 30,
                height: 30,
                borderRadius: 999,
                background: '#22C55E',
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <Check size={16} strokeWidth={3} />
            </div>
          </div>

          <div style={{ display: 'flex', gap: 6 }}>
            <span
              style={{
                flex: 1,
                background: 'var(--surface-subtle)',
                borderRadius: 999,
                padding: '6px 8px',
                fontSize: 11,
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 4,
              }}
            >
              <QrCode size={12} /> Scan QR
            </span>
            <span
              style={{
                flex: 1,
                background: '#FFD447',
                color: '#141416',
                borderRadius: 999,
                padding: '6px 8px',
                fontSize: 11,
                fontWeight: 800,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 4,
              }}
            >
              <Zap size={12} /> Settle UPI
            </span>
          </div>
        </div>
      </div>
    ),
  },
];

/**
 * Slick, swipeable 3-slide welcome onboarding shown to first-time users.
 */
export const OnboardingCarousel: React.FC<OnboardingCarouselProps> = ({
  onGetStarted,
  onLogin,
  isPostAuth = false,
}) => {
  const [index, setIndex] = useState(0);
  const [dragOffsetPx, setDragOffsetPx] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const indexRef = useRef(index);
  indexRef.current = index;

  const gestureRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startTime: number;
    axis: 'horizontal' | 'vertical' | null;
    isMouse: boolean;
  } | null>(null);

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const g = gestureRef.current;
      if (!g || e.pointerId !== g.pointerId) return;

      const dx = e.clientX - g.startX;
      const dy = e.clientY - g.startY;

      if (g.axis === null) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        if (Math.abs(dy) >= Math.abs(dx)) {
          g.axis = 'vertical';
          gestureRef.current = null;
          return;
        }
        g.axis = 'horizontal';
        setIsDragging(true);
      }

      if (g.isMouse) window.getSelection()?.removeAllRanges();
      const idx = indexRef.current;
      const pastEdge = (idx === 0 && dx > 0) || (idx === SLIDES.length - 1 && dx < 0);
      setDragOffsetPx(pastEdge ? dx * 0.25 : dx);
    };

    const finishGesture = (e: PointerEvent) => {
      const g = gestureRef.current;
      if (!g || e.pointerId !== g.pointerId) return;
      gestureRef.current = null;

      if (g.axis !== 'horizontal') {
        setIsDragging(false);
        setDragOffsetPx(0);
        return;
      }

      const dx = e.clientX - g.startX;
      const elapsed = Math.max(1, performance.now() - g.startTime);
      const velocity = dx / elapsed;
      const width = viewportRef.current?.clientWidth || 360;
      const passed = Math.abs(dx) > Math.min(64, width * 0.2) || (Math.abs(velocity) > 0.35 && Math.abs(dx) > 20);

      const idx = indexRef.current;
      if (passed) {
        if (dx < 0 && idx < SLIDES.length - 1) setIndex(idx + 1);
        else if (dx > 0 && idx > 0) setIndex(idx - 1);
      }

      setIsDragging(false);
      setDragOffsetPx(0);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', finishGesture);
    window.addEventListener('pointercancel', finishGesture);

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', finishGesture);
      window.removeEventListener('pointercancel', finishGesture);
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if ((e.target as HTMLElement | null)?.closest('button, a')) return;
    gestureRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startTime: performance.now(),
      axis: null,
      isMouse: e.pointerType === 'mouse',
    };
  };

  const isLast = index === SLIDES.length - 1;

  return (
    <div
      className="onboarding-shell"
      style={{
        display: 'flex',
        flexDirection: 'column',
        flex: 1,
        minHeight: '100%',
        justifyContent: 'space-between',
        gap: 14,
        paddingTop: 4,
        paddingBottom: 6,
      }}
    >
      {/* Top navigation bar: Back on 2-3, Skip on 1-2 */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: 40 }}>
        {index > 0 ? (
          <button
            type="button"
            className="icon-btn-48"
            onClick={() => setIndex((i) => Math.max(0, i - 1))}
            aria-label="Previous slide"
            style={{
              width: 38,
              height: 38,
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              color: 'var(--text-primary)',
            }}
          >
            <ArrowLeft size={17} />
          </button>
        ) : (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '5px 11px',
              borderRadius: 999,
              background: '#FFD447',
              color: '#141416',
              fontSize: 11,
              fontWeight: 800,
              letterSpacing: '0.04em',
            }}
          >
            PADPAY
          </span>
        )}

        {!isLast ? (
          <button
            type="button"
            onClick={onLogin}
            style={{
              padding: '6px 12px',
              borderRadius: 999,
              fontSize: 13,
              fontWeight: 700,
              color: 'var(--text-secondary)',
            }}
          >
            Skip
          </button>
        ) : (
          <span className="t-caption" style={{ fontWeight: 700 }}>
            3 / 3
          </span>
        )}
      </div>

      {/* Swipeable slides track */}
      <div
        ref={viewportRef}
        onPointerDown={handlePointerDown}
        style={{
          overflow: 'hidden',
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          touchAction: 'pan-y',
          userSelect: isDragging ? 'none' : undefined,
        }}
      >
        <div
          style={{
            display: 'flex',
            width: '100%',
            transform: `translate3d(calc(-${index * 100}% + ${dragOffsetPx}px), 0, 0)`,
            transition: isDragging ? 'none' : 'transform 320ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          {SLIDES.map((slide) => (
            <div
              key={slide.id}
              className="onboarding-slide"
              style={{
                flex: '0 0 100%',
                width: '100%',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
                gap: 16,
                padding: '4px 6px',
              }}
            >
              {slide.renderArt()}

              <div className="onboarding-slide-copy" style={{ display: 'flex', flexDirection: 'column', gap: 8, maxWidth: 300 }}>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 800,
                    letterSpacing: '0.08em',
                    color: 'var(--accent-orange)',
                  }}
                >
                  {slide.eyebrow}
                </span>
                <h1
                  style={{
                    margin: 0,
                    fontSize: 26,
                    fontWeight: 800,
                    lineHeight: 1.15,
                    letterSpacing: '-0.03em',
                  }}
                >
                  {slide.title}
                </h1>
                <p
                  style={{
                    margin: 0,
                    fontSize: 13.5,
                    lineHeight: 1.5,
                    color: 'var(--text-secondary)',
                  }}
                >
                  {slide.subtitle}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Expanding pill indicator + CTA + Log in link */}
      <div className="onboarding-footer" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }} role="tablist" aria-label="Onboarding slides">
          {SLIDES.map((s, i) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={`Slide ${i + 1}`}
              onClick={() => setIndex(i)}
              style={{
                width: i === index ? 24 : 7,
                height: 7,
                borderRadius: 999,
                background: i === index ? '#141416' : 'var(--border-strong)',
                transition: 'width 240ms ease, background 240ms ease',
              }}
            />
          ))}
        </div>

        <button
          type="button"
          className="btn-pill onboarding-cta-btn"
          onClick={() => {
            if (isLast) onGetStarted();
            else setIndex((i) => i + 1);
          }}
          style={{
            width: '100%',
            background: '#FFD447',
            color: '#141416',
            fontWeight: 800,
          }}
        >
          {isLast ? (isPostAuth ? 'Continue to Room Setup' : 'Get Started') : 'Continue'}
          <ArrowRight size={17} />
        </button>

        {!isPostAuth && (
          <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
            Already have an account?{' '}
            <button
              type="button"
              onClick={onLogin}
              style={{
                fontWeight: 800,
                color: 'var(--text-primary)',
                textDecoration: 'underline',
                textUnderlineOffset: 3,
              }}
            >
              Log in
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
