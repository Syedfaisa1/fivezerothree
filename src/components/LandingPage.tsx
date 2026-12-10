import React from 'react';
import {
  ArrowRight,
  Download,
  Gamepad2,
  Lock,
  ReceiptText,
  Scale,
  ShieldCheck,
  UtensilsCrossed,
} from 'lucide-react';

interface LandingPageProps {
  onLogin: () => void;
  onGetStarted: () => void;
  onOpenDownload: () => void;
}

const FEATURES = [
  {
    title: 'Smart Expense Splitting',
    desc: 'Log rent, Wi-Fi, groceries, and utilities in seconds with equal, selected, or meal-weighted splits.',
    icon: ReceiptText,
    bg: 'linear-gradient(135deg, #FFC9A9 0%, #FFA97A 100%)',
  },
  {
    title: 'One-Tap Settlement',
    desc: 'Automatically calculates minimum transfers between flatmates so everyone settles up without confusion.',
    icon: Scale,
    bg: '#C7B9FF',
  },
  {
    title: 'Weekly Meal Planner',
    desc: 'Keep track of daily breakfast, lunch, and dinner menus plus meal counts for fair kitchen splits.',
    icon: UtensilsCrossed,
    bg: '#FFD447',
  },
  {
    title: 'Fun Room Games',
    desc: 'Play Tic Tac Toe and Memory Match together online, vs computer, or pass-the-phone. Pure fun, no money.',
    icon: Gamepad2,
    bg: '#A7F3B5',
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  onLogin,
  onGetStarted,
  onOpenDownload,
}) => {
  return (
    <div
      className="landing-page-root"
      style={{
        width: '100%',
        maxWidth: 960,
        margin: '0 auto',
        display: 'flex',
        flexDirection: 'column',
        gap: 20,
        paddingBottom: 24,
      }}
    >
      {/* Public Top Navigation */}
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          padding: '6px 2px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <img
            src="/icon.svg"
            alt="PadPay logo"
            width={36}
            height={36}
            style={{ borderRadius: 11, flexShrink: 0 }}
          />
          <div>
            <div style={{ fontWeight: 800, fontSize: 17, lineHeight: 1.1 }}>PadPay</div>
            <div className="t-caption" style={{ fontSize: 11.5 }}>
              Split Rent &amp; Bills
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            className="btn-sm-pill btn-secondary"
            onClick={onLogin}
          >
            Log In
          </button>
          <button
            type="button"
            className="btn-sm-pill btn-primary"
            onClick={onGetStarted}
          >
            Get Started
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <section
        className="card"
        style={{
          padding: '28px 24px',
          borderRadius: 28,
          background:
            'linear-gradient(145deg, #FFF6EE 0%, #FFE4D1 55%, #FFD44733 100%)',
          color: '#141416',
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
        }}
      >
        <span
          style={{
            alignSelf: 'flex-start',
            padding: '5px 12px',
            borderRadius: 999,
            background: '#FFD447',
            color: '#141416',
            fontWeight: 800,
            fontSize: 11.5,
            letterSpacing: '0.05em',
          }}
        >
          PADPAY • ROOMMATE EXPENSE &amp; FUN HUB
        </span>

        <h1
          style={{
            margin: 0,
            fontSize: 'clamp(26px, 4vw, 38px)',
            lineHeight: 1.12,
            fontWeight: 800,
            letterSpacing: '-0.03em',
          }}
        >
          Split flat rent, meals &amp; bills without the awkward math.
        </h1>

        <p
          style={{
            margin: 0,
            fontSize: 15,
            lineHeight: 1.5,
            color: '#3D3B37',
            maxWidth: 680,
          }}
        >
          PadPay is a shared flatmate web app for tracking household expenses, planning
          weekly meals, calculating minimum UPI settlements, and playing casual room
          games together.
        </p>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 10,
            marginTop: 4,
          }}
        >
          <button
            type="button"
            className="btn-pill btn-primary"
            onClick={onGetStarted}
          >
            Get Started Free <ArrowRight size={17} />
          </button>
          <button
            type="button"
            className="btn-pill btn-secondary"
            onClick={onLogin}
            style={{ background: '#FFFFFF', color: '#141416' }}
          >
            Log In
          </button>
          <button
            type="button"
            className="btn-pill btn-secondary"
            onClick={onOpenDownload}
            style={{ background: 'rgba(255,255,255,0.72)', color: '#141416' }}
          >
            <Download size={16} /> Install App
          </button>
        </div>
      </section>

      {/* Bento Feature Grid */}
      <section aria-label="PadPay features">
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: 12,
          }}
        >
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                style={{
                  padding: 18,
                  borderRadius: 22,
                  background: f.bg,
                  color: '#141416',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                  boxShadow: 'var(--shadow-sm)',
                }}
              >
                <span
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 13,
                    background: 'rgba(255,255,255,0.78)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Icon size={20} />
                </span>
                <div style={{ fontWeight: 800, fontSize: 16 }}>{f.title}</div>
                <div style={{ fontSize: 13, lineHeight: 1.45, fontWeight: 600, opacity: 0.82 }}>
                  {f.desc}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Transparency & Google Sign-In Data Usage Section */}
      <section
        className="card"
        aria-label="Data usage and privacy"
        style={{
          padding: 20,
          borderRadius: 24,
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span
            style={{
              width: 36,
              height: 36,
              borderRadius: 11,
              background: '#A7F3B5',
              color: '#141416',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <ShieldCheck size={19} />
          </span>
          <div>
            <h2 className="t-section" style={{ margin: 0, fontSize: 17 }}>
              How PadPay Uses Your Data
            </h2>
            <div className="t-caption">
              Transparent authentication and private room data
            </div>
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: 10,
          }}
        >
          <div
            style={{
              padding: 14,
              borderRadius: 16,
              background: 'var(--surface-subtle)',
              fontSize: 13,
              lineHeight: 1.5,
            }}
          >
            <strong style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
              <Lock size={14} /> Google Sign-In &amp; Account Info
            </strong>
            PadPay uses Google Sign-In (your name, email address, and basic profile) solely
            to create and authenticate your user account and link you to your flatmate room.
          </div>

          <div
            style={{
              padding: 14,
              borderRadius: 16,
              background: 'var(--surface-subtle)',
              fontSize: 13,
              lineHeight: 1.5,
            }}
          >
            <strong style={{ display: 'block', marginBottom: 4 }}>
              Private Flat Data Only
            </strong>
            Shared expenses, meal plans, and balances are visible only to members of your
            private room. We never sell user data, show ads, or access Gmail or Contacts.
          </div>
        </div>
      </section>

      {/* Public Footer with matching Privacy Policy link */}
      <footer
        style={{
          padding: '12px 4px',
          borderTop: '1px solid var(--border)',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          fontSize: 12.5,
          color: 'var(--text-secondary)',
        }}
      >
        <div>
          <strong>PadPay</strong> - Split Rent &amp; Bills
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <a
            href="/privacy.html"
            style={{ color: 'var(--text-primary)', fontWeight: 700, textDecoration: 'underline' }}
          >
            Privacy Policy
          </a>
          <a
            href="/terms.html"
            style={{ color: 'var(--text-primary)', fontWeight: 700, textDecoration: 'underline' }}
          >
            Terms of Service
          </a>
          <a
            href="/download"
            onClick={(e) => {
              e.preventDefault();
              onOpenDownload();
            }}
            style={{ color: 'var(--text-primary)', fontWeight: 700, textDecoration: 'underline' }}
          >
            Install App
          </a>
        </div>
      </footer>
    </div>
  );
};
