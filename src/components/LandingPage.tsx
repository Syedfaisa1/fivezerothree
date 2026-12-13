import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Download,
  Gamepad2,
  Home,
  LayoutGrid,
  Moon,
  Plus,
  QrCode,
  ReceiptText,
  RotateCcw,
  Sun,
  UtensilsCrossed,
} from 'lucide-react';

interface LandingPageProps {
  onLogin: () => void;
  onGetStarted: () => void;
  onOpenDownload: () => void;
}

const TOTAL_SLIDES = 7;

const KEY_TAGS = [
  'Equal splits',
  'Meal-weighted',
  'UPI settle',
  'QR invite',
  'Dark mode',
  'Offline PWA',
  'Fun games',
];

const BlurWords: React.FC<{
  text: string;
  baseDelay?: number;
}> = ({ text, baseDelay = 0 }) => {
  const words = text.split(' ');
  return (
    <>
      {words.map((word, idx) => (
        <motion.span
          key={`${word}-${idx}`}
          initial={{ opacity: 0, y: 14, filter: 'blur(8px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          transition={{
            duration: 0.65,
            delay: baseDelay + idx * 0.038,
            ease: [0.16, 1, 0.3, 1],
          }}
          style={{ display: 'inline-block', marginRight: '0.26em' }}
        >
          {word}
        </motion.span>
      ))}
    </>
  );
};

export const LandingPage: React.FC<LandingPageProps> = ({
  onLogin,
  onGetStarted,
  onOpenDownload,
}) => {
  const [slide, setSlide] = useState(0);
  const [darkTheme, setDarkTheme] = useState(true);
  const wheelLockRef = useRef(0);
  const touchStartYRef = useRef<number | null>(null);

  const goTo = useCallback((next: number) => {
    setSlide(Math.max(0, Math.min(TOTAL_SLIDES - 1, next)));
  }, []);

  const stepSlide = useCallback((delta: number) => {
    setSlide((prev) => Math.max(0, Math.min(TOTAL_SLIDES - 1, prev + delta)));
  }, []);

  // Keyboard navigation (Arrow keys + WASD)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight' || e.key === 's' || e.key === 'd') {
        e.preventDefault();
        stepSlide(1);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft' || e.key === 'w' || e.key === 'a') {
        e.preventDefault();
        stepSlide(-1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stepSlide]);

  // Wheel navigation with debounce
  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const now = performance.now();
    if (now - wheelLockRef.current < 520) return;
    if (Math.abs(e.deltaY) < 18) return;
    wheelLockRef.current = now;
    stepSlide(e.deltaY > 0 ? 1 : -1);
  };

  // Touch swipe navigation
  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchStartYRef.current = e.touches[0]?.clientY ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartYRef.current === null) return;
    const endY = e.changedTouches[0]?.clientY ?? touchStartYRef.current;
    const dy = touchStartYRef.current - endY;
    touchStartYRef.current = null;
    if (Math.abs(dy) > 40) {
      stepSlide(dy > 0 ? 1 : -1);
    }
  };

  const isFinale = slide === TOTAL_SLIDES - 1;
  const bgColor = isFinale ? '#1c1c1c' : darkTheme ? '#1c1c1c' : '#dcdad4';
  const textColor = isFinale ? '#c3c3c3' : darkTheme ? '#c3c3c3' : '#1c1c1c';
  const mutedColor = isFinale ? '#8f8f8f' : darkTheme ? '#8f8f8f' : '#575550';
  const tagBg = darkTheme ? '#2d2d2d' : '#cac7c0';
  const accentColor = darkTheme || isFinale ? '#f38066' : '#dc4523';
  const ctaBg = isFinale || darkTheme ? '#c3c3c3' : '#1c1c1c';
  const ctaInk = isFinale || darkTheme ? '#1c1c1c' : '#e6e4de';

  const progressRatio = (slide + 1) / TOTAL_SLIDES;

  return (
    <div
      className="hm-stage landing-page-root"
      onWheel={handleWheel}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      style={{
        background: bgColor,
        color: textColor,
      }}
    >
      {/* Top 3px Coral Progress Bar */}
      <div
        className="hm-progress"
        style={{
          background: accentColor,
          transform: `scaleX(${progressRatio})`,
        }}
      />

      {/* Subtle Vertical Grid Lines */}
      <div className="hm-grid" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
      </div>

      {/* Subtle Film-Grain Overlay */}
      <div className="hm-noise" aria-hidden="true" />

      {/* Minimal Fixed Header */}
      <header className="hm-header">
        <a
          href="#"
          onClick={(e) => {
            e.preventDefault();
            goTo(0);
          }}
          className="hm-brand"
          style={{ color: textColor }}
        >
          <img
            src="/icon.svg"
            alt="PadPay"
            width={28}
            height={28}
            style={{ borderRadius: 8 }}
          />
          <span>PadPay</span>
        </a>

        <div className="hm-header-right">
          <button
            type="button"
            className="hm-header-link"
            onClick={() => setDarkTheme((v) => !v)}
            style={{ color: textColor }}
            aria-label="Toggle light or dark landing theme"
          >
            {darkTheme ? <Sun size={15} /> : <Moon size={15} />}
            <span className="hm-hide-sm">{darkTheme ? 'Light theme' : 'Dark theme'}</span>
          </button>

          <a href="/privacy.html" className="hm-header-link" style={{ color: textColor }}>
            Privacy Policy
          </a>

          <a href="/terms.html" className="hm-header-link hm-hide-sm" style={{ color: textColor }}>
            Terms
          </a>

          <button
            type="button"
            className="hm-header-btn"
            onClick={onLogin}
            style={{
              borderColor: darkTheme || isFinale ? 'rgba(255,255,255,0.22)' : 'rgba(28,28,28,0.24)',
              color: textColor,
            }}
          >
            Log In
          </button>
        </div>
      </header>

      {/* Left Vertical Tick Rail */}
      <nav className="hm-ticks" aria-label="Slide progress">
        {Array.from({ length: TOTAL_SLIDES }).map((_, idx) => {
          const active = slide === idx;
          const isEdge = idx === 0 || idx === TOTAL_SLIDES - 1;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => goTo(idx)}
              aria-label={`Go to slide ${idx + 1}`}
              className="hm-tick-btn"
            >
              <span
                style={{
                  display: 'block',
                  width: active || isEdge ? 14 : 8,
                  height: active ? 2.5 : isEdge ? 2 : 1,
                  borderRadius: 999,
                  background: active ? accentColor : textColor,
                  opacity: active ? 1 : 0.42,
                  transition: 'all 260ms cubic-bezier(.16, 1, .3, 1)',
                }}
              />
            </button>
          );
        })}
      </nav>

      {/* Bottom-Left Minimal D-Pad Indicator (replaces bulky pill) */}
      <div className="hm-dpad" aria-label="Slide controls">
        <button
          type="button"
          className="hm-dpad-up"
          onClick={() => stepSlide(-1)}
          disabled={slide === 0}
          aria-label="Previous slide"
          style={{ background: slide > 0 ? accentColor : textColor, opacity: slide === 0 ? 0.25 : 0.9 }}
        />
        <button
          type="button"
          className="hm-dpad-left"
          onClick={() => stepSlide(-1)}
          disabled={slide === 0}
          aria-label="Previous slide"
          style={{ background: textColor, opacity: slide === 0 ? 0.2 : 0.5 }}
        />
        <button
          type="button"
          className="hm-dpad-down"
          onClick={() => stepSlide(1)}
          disabled={slide === TOTAL_SLIDES - 1}
          aria-label="Next slide"
          style={{
            background: slide < TOTAL_SLIDES - 1 ? accentColor : textColor,
            opacity: slide === TOTAL_SLIDES - 1 ? 0.25 : 0.95,
          }}
        />
        <button
          type="button"
          className="hm-dpad-right"
          onClick={() => stepSlide(1)}
          disabled={slide === TOTAL_SLIDES - 1}
          aria-label="Next slide"
          style={{ background: textColor, opacity: slide === TOTAL_SLIDES - 1 ? 0.2 : 0.5 }}
        />
      </div>

      {/* Bottom-Right Developer Profile Pill */}
      <a
        href="https://syedfaisal-5h8f.vercel.app/#home"
        target="_blank"
        rel="noopener noreferrer"
        className="hm-dev-pill"
        style={{
          color: textColor,
          borderColor:
            darkTheme || isFinale
              ? 'rgba(255, 255, 255, 0.16)'
              : 'rgba(28, 28, 28, 0.16)',
        }}
        aria-label="Developed by Syed Faisal - visit portfolio"
      >
        <span className="hm-dev-avatar" style={{ background: accentColor, color: '#1c1c1c' }}>
          SF
        </span>
        <span className="hm-dev-text">
          <span className="hm-hide-sm" style={{ opacity: 0.72, fontWeight: 500 }}>
            Developed by{' '}
          </span>
          <strong>Syed Faisal</strong>
        </span>
        <ArrowUpRight size={13} style={{ opacity: 0.75, flexShrink: 0 }} />
      </a>

      {/* Main Slide Stage */}
      <main className="hm-main">
        {slide === 0 && (
          <div className="hm-hero">
            <div className="hm-hero-copy">
              <motion.div
                initial={{ opacity: 0, y: 12, filter: 'blur(6px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                transition={{ duration: 0.5 }}
                style={{ marginBottom: 14 }}
              >
                <img
                  src="/icon.svg"
                  alt="PadPay"
                  width={54}
                  height={54}
                  style={{ borderRadius: 15, boxShadow: '0 10px 26px rgba(0,0,0,0.22)' }}
                />
              </motion.div>

              <h1 className="hm-hero-title">
                <BlurWords text="Manage Your Flat Split" />
              </h1>

              <motion.p
                className="hm-hero-sub"
                initial={{ opacity: 0, y: 14, filter: 'blur(6px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                transition={{ duration: 0.65, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
                style={{ color: mutedColor }}
              >
                <span style={{ position: 'relative', display: 'inline-block', color: textColor, fontWeight: 600 }}>
                  Completely free
                  <svg
                    viewBox="0 0 180 14"
                    fill="none"
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      left: 0,
                      bottom: -6,
                      width: '100%',
                      height: 10,
                    }}
                  >
                    <path
                      d="M2 9C44 2 122 2 178 8"
                      stroke="#FF6B35"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>{' '}
                - split rent, meals &amp; play room games with zero ads
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 14, filter: 'blur(6px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                transition={{ duration: 0.65, delay: 0.24, ease: [0.16, 1, 0.3, 1] }}
                className="hm-hero-actions"
              >
                <button
                  type="button"
                  className="hm-pill-cta"
                  onClick={onGetStarted}
                  style={{ background: ctaBg, color: ctaInk }}
                >
                  Get Started Free <ArrowRight size={16} />
                </button>
                <button
                  type="button"
                  className="hm-pill-ghost"
                  onClick={onOpenDownload}
                  style={{
                    color: textColor,
                    borderColor: darkTheme ? 'rgba(255,255,255,0.22)' : 'rgba(28,28,28,0.22)',
                  }}
                >
                  <Download size={14} /> Install App
                </button>
              </motion.div>
            </div>
          </div>
        )}

        {slide >= 1 && slide <= 5 && (
          <div className="hm-three-col">
            {/* Left Column */}
            <AnimatePresence mode="wait">
              <motion.div
                key={`left-${slide}`}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="hm-col-left"
              >
                <img
                  src="/icon.svg"
                  alt="PadPay"
                  width={40}
                  height={40}
                  style={{ borderRadius: 11 }}
                />
                <h2 className="hm-slide-title">
                  {slide === 1 && <BlurWords text="Simple and playful flat UI" />}
                  {slide === 2 && <BlurWords text="Scan QR and join fast" />}
                  {slide === 3 && <BlurWords text="Settle up in one tap" />}
                  {slide === 4 && <BlurWords text="Plan daily meals together" />}
                  {slide === 5 && <BlurWords text="More than just splits" />}
                </h2>
                <p className="hm-slide-desc" style={{ color: mutedColor }}>
                  {slide === 1 &&
                    'Minimalist bento design built for flatmates, with automatic light and dark themes.'}
                  {slide === 2 &&
                    'Add a roommate in seconds with a single-use QR invite and secure Google Sign-In.'}
                  {slide === 3 &&
                    'Minimum-transfer math calculates who pays whom so you settle via UPI in one tap.'}
                  {slide === 4 &&
                    'Keep everyone synced on breakfast, lunch, dinner, and fair meal-weighted splits.'}
                  {slide === 5 &&
                    'Built-in Fun Games Hub with Tic Tac Toe and Memory Match for offline, bot, or online rooms.'}
                </p>
                <button
                  type="button"
                  className="hm-pill-cta"
                  onClick={onGetStarted}
                  style={{ background: ctaBg, color: ctaInk, alignSelf: 'flex-start' }}
                >
                  Open PadPay <ArrowRight size={15} />
                </button>
              </motion.div>
            </AnimatePresence>

            {/* Center Column Spacer (occupied by persistent gliding PhoneFrame) */}
            <div className="hm-col-center hm-phone-slot" aria-hidden="true" />

            {/* Right Column */}
            <AnimatePresence mode="wait">
              <motion.div
                key={`right-${slide}`}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.45, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                className="hm-col-right"
              >
                {slide === 1 && (
                  <>
                    <div className="hm-feat-block">
                      <h3>No limits</h3>
                      <p style={{ color: mutedColor }}>
                        Add unlimited expenses, categories, and roommates inside your private room.
                      </p>
                    </div>
                    <div className="hm-feat-block">
                      <h3>No ads or subscriptions</h3>
                      <p style={{ color: mutedColor }}>
                        PadPay is completely free for shared apartments, hostels, and trips.
                      </p>
                    </div>
                    <div className="hm-feat-block">
                      <h3>Key features</h3>
                      <div className="hm-tags">
                        {KEY_TAGS.map((tag) => (
                          <span key={tag} className="hm-tag" style={{ background: tagBg, color: textColor }}>
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {slide === 2 && (
                  <>
                    <div className="hm-feat-block">
                      <h3>Single-use QR invites</h3>
                      <p style={{ color: mutedColor }}>
                        Roommates scan their personal QR code to claim their seat and join right away.
                      </p>
                    </div>
                    <div className="hm-feat-block">
                      <h3>Transparent Google Sign-In</h3>
                      <p style={{ color: mutedColor }}>
                        PadPay uses your name and email solely to authenticate your account and link your room. Never accesses Gmail or Contacts.
                      </p>
                    </div>
                    <div className="hm-feat-block">
                      <h3>Private flat data</h3>
                      <p style={{ color: mutedColor }}>
                        Bills, meals, and balances stay strictly inside your invited room members.
                      </p>
                    </div>
                  </>
                )}

                {slide === 3 && (
                  <>
                    <div className="hm-feat-block">
                      <h3>Minimum transfers</h3>
                      <p style={{ color: mutedColor }}>
                        Turns a messy web of IOUs into the smallest number of payments.
                      </p>
                    </div>
                    <div className="hm-feat-block">
                      <h3>Instant UPI pay</h3>
                      <p style={{ color: mutedColor }}>
                        Tap any settlement card to pay directly with UPI and mark it settled.
                      </p>
                    </div>
                    <div className="hm-feat-block">
                      <h3>Monthly close</h3>
                      <p style={{ color: mutedColor }}>
                        Lock settled months and export clean PDF or CSV reports anytime.
                      </p>
                    </div>
                  </>
                )}

                {slide === 4 && (
                  <>
                    <div className="hm-feat-block">
                      <h3>Shared weekly menu</h3>
                      <p style={{ color: mutedColor }}>
                        Everyone sees what is cooking today for breakfast, lunch, and dinner.
                      </p>
                    </div>
                    <div className="hm-feat-block">
                      <h3>Meal-weighted splits</h3>
                      <p style={{ color: mutedColor }}>
                        Automatically split grocery &amp; cook bills fairly by how many meals each person ate.
                      </p>
                    </div>
                  </>
                )}

                {slide === 5 && (
                  <>
                    <div className="hm-feat-block">
                      <h3>Online, Bots &amp; Pass-the-Phone</h3>
                      <p style={{ color: mutedColor }}>
                        Play Tic Tac Toe and Memory Match against Easy/Medium/Hard bots, in live rooms, or offline on one phone.
                      </p>
                    </div>
                    <div className="hm-feat-block">
                      <h3>Pure fun, zero money</h3>
                      <p style={{ color: mutedColor }}>
                        No stakes, no bets, no links to expenses - just friendly roommate games.
                      </p>
                    </div>
                  </>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        )}

        {slide === 6 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="hm-finale"
          >
            <div className="hm-finale-kicker">PADPAY - SPLIT RENT, MEALS &amp; FUN GAMES</div>
            <button
              type="button"
              className="hm-finale-cta"
              onClick={onGetStarted}
            >
              Get Started Free <ArrowRight size={34} />
            </button>

            <div className="hm-finale-sub-actions">
              <button
                type="button"
                className="hm-pill-ghost"
                onClick={onLogin}
                style={{ color: '#c3c3c3', borderColor: 'rgba(255,255,255,0.24)' }}
              >
                Log In to Your Room
              </button>
              <button
                type="button"
                className="hm-pill-ghost"
                onClick={onOpenDownload}
                style={{ color: '#c3c3c3', borderColor: 'rgba(255,255,255,0.24)' }}
              >
                <Download size={15} /> Install PWA App
              </button>
            </div>

            <button
              type="button"
              onClick={() => goTo(0)}
              aria-label="Restart presentation"
              className="hm-restart-btn"
              style={{ background: accentColor, color: '#1c1c1c' }}
            >
              <RotateCcw size={26} />
              <span>Restart</span>
            </button>

            <div className="hm-finale-links">
              <a href="/privacy.html">Privacy Policy</a>
              <span>•</span>
              <a href="/terms.html">Terms of Service</a>
            </div>
          </motion.div>
        )}
        {/* Persistent Gliding Titanium Phone (peeks up on Slide 1, glides to center on Slides 2-6) */}
        <motion.div
          className={`hm-persistent-phone ${slide === 0 ? 'is-hero' : slide === 6 ? 'is-hidden' : 'is-center'}`}
          initial={false}
          animate={
            slide === 0
              ? { y: '56%', scale: 1.55, opacity: 1 }
              : slide === 6
                ? { y: '20%', scale: 0.85, opacity: 0 }
                : { y: '0%', scale: 1, opacity: 1 }
          }
          transition={{ duration: 1.15, ease: [0.3, 0, 0.1, 1] }}
          style={{ pointerEvents: slide === 6 ? 'none' : 'auto' }}
        >
          <PhoneFrame slide={slide} dark={darkTheme} />
        </motion.div>
      </main>
    </div>
  );
};

const PhoneFrame: React.FC<{ slide: number; dark: boolean }> = ({ slide, dark }) => {
  const [introLoader, setIntroLoader] = useState<'none' | 'coral' | 'squircle'>('none');
  const prevSlideRef = useRef(slide);
  const playedIntroRef = useRef(false);

  // Play the PadPay loader animation inside the phone on the first scroll from Slide 1 -> Slide 2
  useEffect(() => {
    const prev = prevSlideRef.current;
    prevSlideRef.current = slide;
    if (prev === 0 && slide === 1 && !playedIntroRef.current) {
      playedIntroRef.current = true;
      setIntroLoader('coral');
      const t1 = window.setTimeout(() => setIntroLoader('squircle'), 450);
      const t2 = window.setTimeout(() => setIntroLoader('none'), 1050);
      return () => {
        window.clearTimeout(t1);
        window.clearTimeout(t2);
      };
    }
  }, [slide]);

  const showLoaderOverlay = slide === 1 && introLoader !== 'none';
  const screenBg =
    slide === 0 || (showLoaderOverlay && introLoader === 'coral')
      ? '#FF6B35'
      : showLoaderOverlay
      ? '#FFFFFF'
      : dark
      ? '#18181C'
      : '#FAF8F5';
  const screenInk =
    slide === 0 || (showLoaderOverlay && introLoader === 'coral')
      ? '#FFFFFF'
      : dark && !showLoaderOverlay
      ? '#F4F3EF'
      : '#141416';
  const cardSurface = dark ? '#24242A' : '#FFFFFF';
  const cardBorder = dark ? 'rgba(255,255,255,0.08)' : 'rgba(20,20,22,0.08)';

  return (
    <div className="hm-phone-bezel">
      {/* Realistic physical side buttons */}
      <span className="hm-hw-btn hm-hw-silent" aria-hidden="true" />
      <span className="hm-hw-btn hm-hw-vol-up" aria-hidden="true" />
      <span className="hm-hw-btn hm-hw-vol-down" aria-hidden="true" />
      <span className="hm-hw-btn hm-hw-power" aria-hidden="true" />

      <div
        className="hm-phone-screen"
        style={{
          background: screenBg,
          color: screenInk,
        }}
      >
        {/* Dynamic Island + Status Bar */}
        <div className="hm-phone-status">
          <span>9:41</span>
          <span className="hm-dynamic-island" />
          <span>5G</span>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={showLoaderOverlay ? `loader-${introLoader}` : slide}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.32, ease: [0.32, 0.72, 0, 1] }}
            className="hm-phone-body"
          >
            {(slide === 0 || showLoaderOverlay) && (
              <div
                style={{
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 12,
                }}
              >
                <motion.div
                  animate={
                    introLoader === 'squircle'
                      ? { scale: [0.85, 1.08, 1], rotate: [0, -3, 0] }
                      : { scale: 1, rotate: 0 }
                  }
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                >
                  <svg width="88" height="88" viewBox="0 0 160 160" fill="none" aria-hidden="true">
                    <path
                      d="M76 22C72 22 68 23.5 64.5 26.5L22 62C17.5 65.8 15 71.2 15 77V127C15 135.8 22.2 143 31 143H76V22Z"
                      fill="#FFFFFF"
                      stroke={introLoader === 'squircle' ? '#FF6B35' : 'none'}
                      strokeWidth="4"
                    />
                    <path
                      d="M84 22V143H129C137.8 143 145 135.8 145 127V77C145 71.2 142.5 65.8 138 62L95.5 26.5C92 23.5 88 22 84 22Z"
                      fill="#FFD447"
                      stroke={introLoader === 'squircle' ? '#FF6B35' : 'none'}
                      strokeWidth="4"
                    />
                    <ellipse cx="54" cy="88" rx="8" ry="10" fill="#141416" />
                    <ellipse cx="106" cy="88" rx="8" ry="10" fill="#141416" />
                    <path
                      d="M68 112C73 119 87 119 92 112"
                      stroke="#141416"
                      strokeWidth="6.5"
                      strokeLinecap="round"
                    />
                  </svg>
                </motion.div>
                <div style={{ fontWeight: 800, fontSize: 18 }}>PadPay</div>
              </div>
            )}

            {slide === 1 && !showLoaderOverlay && (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontSize: 10, opacity: 0.65, fontWeight: 600 }}>Room 503</div>
                    <div style={{ fontSize: 16, fontWeight: 800 }}>Hi, Faisal</div>
                  </div>
                  <span
                    style={{
                      padding: '4px 8px',
                      borderRadius: 999,
                      background: cardSurface,
                      border: `1px solid ${cardBorder}`,
                      fontSize: 10.5,
                      fontWeight: 700,
                    }}
                  >
                    4 mates
                  </span>
                </div>

                <div
                  style={{
                    borderRadius: 18,
                    padding: 13,
                    background: 'linear-gradient(135deg, #FFC9A9 0%, #FFA97A 100%)',
                    color: '#141416',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10.5, fontWeight: 800 }}>
                    <span>December 2026</span>
                    <span style={{ background: '#141416', color: '#fff', padding: '2px 7px', borderRadius: 999 }}>
                      12 bills
                    </span>
                  </div>
                  <div style={{ fontSize: 25, fontWeight: 800, marginTop: 6 }}>₹18,400</div>
                  <div style={{ fontSize: 11, fontWeight: 700, marginTop: 4 }}>Per head: ₹4,600</div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <div style={{ borderRadius: 16, padding: 10, background: '#C7B9FF', color: '#141416' }}>
                    <div style={{ fontSize: 10, fontWeight: 800 }}>You get</div>
                    <div style={{ fontSize: 16, fontWeight: 800, marginTop: 4 }}>₹1,250</div>
                  </div>
                  <div style={{ borderRadius: 16, padding: 10, background: '#FFD447', color: '#141416' }}>
                    <div style={{ fontSize: 10, fontWeight: 800 }}>Plan meals</div>
                    <div style={{ fontSize: 12.5, fontWeight: 800, marginTop: 4 }}>Poha &amp; Chai</div>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
                  {[
                    { label: 'Rent', bg: '#FFB68E', amt: '₹12k' },
                    { label: 'Wi-Fi', bg: '#C7B9FF', amt: '₹999' },
                    { label: 'Meals', bg: '#A7F3B5', amt: '₹5.4k' },
                  ].map((c) => (
                    <div
                      key={c.label}
                      style={{
                        borderRadius: 14,
                        padding: 8,
                        background: c.bg,
                        color: '#141416',
                        fontSize: 10.5,
                        fontWeight: 800,
                      }}
                    >
                      <div>{c.label}</div>
                      <div style={{ marginTop: 4 }}>{c.amt}</div>
                    </div>
                  ))}
                </div>
              </>
            )}

            {slide === 2 && (
              <>
                <div style={{ fontSize: 15, fontWeight: 800 }}>Join Room 503</div>
                <div
                  style={{
                    borderRadius: 18,
                    padding: 14,
                    background: cardSurface,
                    border: `1px solid ${cardBorder}`,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 10,
                  }}
                >
                  <div
                    style={{
                      width: 104,
                      height: 104,
                      borderRadius: 18,
                      background: '#FFD447',
                      color: '#141416',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <QrCode size={58} />
                  </div>
                  <div style={{ fontSize: 12, fontWeight: 800 }}>Aman&apos;s Single-Use Invite</div>
                  <div style={{ fontSize: 10.5, opacity: 0.7, textAlign: 'center' }}>
                    Scan QR or Continue with Google to claim your seat
                  </div>
                  <div
                    style={{
                      width: '100%',
                      padding: '8px 10px',
                      borderRadius: 999,
                      background: '#C7B9FF',
                      color: '#141416',
                      fontSize: 11.5,
                      fontWeight: 800,
                      textAlign: 'center',
                    }}
                  >
                    Continue with Google
                  </div>
                </div>
              </>
            )}

            {slide === 3 && (
              <>
                <div style={{ fontSize: 15, fontWeight: 800 }}>Settlement</div>
                <div
                  style={{
                    borderRadius: 18,
                    padding: 13,
                    background: '#A7F3B5',
                    color: '#141416',
                  }}
                >
                  <div style={{ fontSize: 10.5, fontWeight: 800 }}>Minimum Transfers</div>
                  <div style={{ fontSize: 18, fontWeight: 800, marginTop: 4 }}>1 transfer left</div>
                </div>
                <div
                  style={{
                    borderRadius: 16,
                    padding: 12,
                    background: cardSurface,
                    border: `1px solid ${cardBorder}`,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 800 }}>Aman → Faisal</div>
                    <div style={{ fontSize: 11, opacity: 0.7 }}>₹1,250</div>
                  </div>
                  <span
                    style={{
                      padding: '5px 10px',
                      borderRadius: 999,
                      background: '#141416',
                      color: '#FFFFFF',
                      fontSize: 10.5,
                      fontWeight: 800,
                    }}
                  >
                    UPI Pay
                  </span>
                </div>
                <div
                  style={{
                    marginTop: 'auto',
                    padding: '9px 12px',
                    borderRadius: 14,
                    background: '#141416',
                    color: '#FFFFFF',
                    fontSize: 11.5,
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <CheckCircle2 size={14} color="#A7F3B5" /> Marked as settled!
                </div>
              </>
            )}

            {slide === 4 && (
              <>
                <div style={{ fontSize: 15, fontWeight: 800 }}>Weekly Menu</div>
                {[
                  { meal: 'Breakfast', dish: 'Aloo Paratha + Curd', bg: '#FFD447' },
                  { meal: 'Lunch', dish: 'Dal Tadka, Jeera Rice', bg: '#A7F3B5' },
                  { meal: 'Dinner', dish: 'Paneer Butter Masala', bg: '#C7B9FF' },
                ].map((m) => (
                  <div
                    key={m.meal}
                    style={{
                      borderRadius: 16,
                      padding: 11,
                      background: m.bg,
                      color: '#141416',
                    }}
                  >
                    <div style={{ fontSize: 10, fontWeight: 800, textTransform: 'uppercase' }}>
                      {m.meal}
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 800, marginTop: 2 }}>{m.dish}</div>
                  </div>
                ))}
              </>
            )}

            {slide === 5 && (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ fontSize: 15, fontWeight: 800 }}>Fun Games</div>
                  <Gamepad2 size={16} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <div style={{ borderRadius: 15, padding: 10, background: '#FF7A45', color: '#141416' }}>
                    <div style={{ fontSize: 16 }}>❌</div>
                    <div style={{ fontSize: 11.5, fontWeight: 800, marginTop: 4 }}>Tic Tac Toe</div>
                  </div>
                  <div style={{ borderRadius: 15, padding: 10, background: '#C7B9FF', color: '#141416' }}>
                    <div style={{ fontSize: 16 }}>🃏</div>
                    <div style={{ fontSize: 11.5, fontWeight: 800, marginTop: 4 }}>Memory</div>
                  </div>
                </div>
                <div
                  style={{
                    borderRadius: 16,
                    padding: 10,
                    background: cardSurface,
                    border: `1px solid ${cardBorder}`,
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 1fr)',
                    gap: 6,
                  }}
                >
                  {['X', 'O', '', '', 'X', 'O', '', '', 'X'].map((mark, i) => (
                    <div
                      key={i}
                      style={{
                        aspectRatio: '1 / 1',
                        borderRadius: 8,
                        background: i === 0 || i === 4 || i === 8 ? '#A7F3B5' : dark ? '#303038' : '#F2F0EA',
                        color: i === 0 || i === 4 || i === 8 ? '#141416' : mark === 'X' ? '#FF6B35' : '#7C6AE6',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 900,
                        fontSize: 14,
                      }}
                    >
                      {mark}
                    </div>
                  ))}
                </div>
              </>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Floating Bottom Pill Dock inside Phone */}
        {slide !== 0 && (
          <div className="hm-phone-dock">
            <div className="hm-phone-dock-pill">
              <span className={slide === 1 ? 'active' : ''}>
                <Home size={12} />
              </span>
              <span className={slide === 3 ? 'active' : ''}>
                <ReceiptText size={12} />
              </span>
              <span className={slide === 4 ? 'active' : ''}>
                <UtensilsCrossed size={12} />
              </span>
              <span className={slide === 5 ? 'active' : ''}>
                <LayoutGrid size={12} />
              </span>
            </div>
            <span className="hm-phone-dock-plus">
              <Plus size={13} />
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
