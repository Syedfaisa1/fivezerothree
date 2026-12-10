import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  Download,
  Gamepad2,
  Lock,
  QrCode,
  ReceiptText,
  Scale,
  ShieldCheck,
  Sparkles,
  Users,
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
    desc: 'Split rent, Wi-Fi, electricity, and groceries equally, by selected roommates, or weighted by daily meal counts.',
    icon: ReceiptText,
    bg: 'linear-gradient(135deg, #FFC9A9 0%, #FFA97A 100%)',
  },
  {
    title: 'Minimum-Transfer Settlement',
    desc: 'PadPay calculates the fewest possible transfers so everyone settles up in one tap via UPI.',
    icon: Scale,
    bg: '#C7B9FF',
  },
  {
    title: 'Weekly Meal Planner',
    desc: 'Plan breakfast, lunch, and dinner across the flat and track per-member meal totals effortlessly.',
    icon: UtensilsCrossed,
    bg: '#FFD447',
  },
  {
    title: 'Built-in Fun Room Games',
    desc: 'Play Tic Tac Toe and Memory Match online with friends, vs Computer, or pass-the-phone. Pure fun, zero bets.',
    icon: Gamepad2,
    bg: '#A7F3B5',
  },
];

const STEPS = [
  {
    step: '01',
    title: 'Create your flat or room',
    desc: 'Sign up with Email or Google Sign-In and name your shared flat in under 30 seconds.',
    color: '#FFC9A9',
  },
  {
    step: '02',
    title: 'Invite roommates via QR',
    desc: 'Each flatmate scans their personal QR code or opens your invite link to join instantly.',
    color: '#C7B9FF',
  },
  {
    step: '03',
    title: 'Log bills, meals & games',
    desc: 'Add shared expenses as they happen, update the weekly menu, or start a quick room game.',
    color: '#FFD447',
  },
  {
    step: '04',
    title: 'Settle in one tap',
    desc: 'Check the exact net balance at month-end and clear dues with minimum UPI transfers.',
    color: '#A7F3B5',
  },
];

const FAQS = [
  {
    q: 'Is PadPay free to use?',
    a: 'Yes! PadPay is completely free for roommates and friend groups, with no ads or hidden fees.',
  },
  {
    q: 'How do roommates join my room?',
    a: 'Add their name in Members to generate a single-use QR invite. They scan it with PadPay to claim their profile and join your room automatically.',
  },
  {
    q: 'Why does PadPay offer Google Sign-In?',
    a: 'Google Sign-In lets you create and access your account securely using your name and email address without remembering another password. We never access your Gmail, Contacts, or Drive.',
  },
  {
    q: 'Are the Fun Games tied to real money?',
    a: 'Never. All games in the Fun Games Hub (Tic Tac Toe, Memory Match, and upcoming games) are strictly for entertainment with no money, stakes, or betting.',
  },
];

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

export const LandingPage: React.FC<LandingPageProps> = ({
  onLogin,
  onGetStarted,
  onOpenDownload,
}) => {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div
      className="landing-page-root"
      style={{
        width: '100%',
        maxWidth: 1020,
        margin: '0 auto',
        display: 'flex',
        flexDirection: 'column',
        gap: 36,
        paddingBottom: 32,
      }}
    >
      {/* Sticky Header / Navbar */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 20,
          background: 'rgba(250, 248, 245, 0.88)',
          backdropFilter: 'blur(12px)',
          border: '1px solid var(--border)',
          borderRadius: 20,
          padding: '10px 14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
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
            <div style={{ fontWeight: 800, fontSize: 16, lineHeight: 1.1, color: '#141416' }}>
              PadPay
            </div>
            <div style={{ fontSize: 11, fontWeight: 600, color: '#6E6B64' }}>
              Split Rent &amp; Bills
            </div>
          </div>
        </div>

        <nav
          aria-label="Landing navigation"
          className="landing-nav-links"
          style={{ display: 'flex', alignItems: 'center', gap: 18 }}
        >
          <button
            type="button"
            onClick={() => scrollTo('features')}
            style={{ fontSize: 13.5, fontWeight: 700, color: '#141416' }}
          >
            Features
          </button>
          <button
            type="button"
            onClick={() => scrollTo('how-to-use')}
            style={{ fontSize: 13.5, fontWeight: 700, color: '#141416' }}
          >
            How it Works
          </button>
          <button
            type="button"
            onClick={() => scrollTo('about')}
            style={{ fontSize: 13.5, fontWeight: 700, color: '#141416' }}
          >
            About &amp; Privacy
          </button>
          <button
            type="button"
            onClick={() => scrollTo('faq')}
            style={{ fontSize: 13.5, fontWeight: 700, color: '#141416' }}
          >
            FAQ
          </button>
        </nav>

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

      {/* Hero Section: Animated Copy + Live Mobile UI Showcase */}
      <section
        className="landing-hero-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
          gap: 24,
          alignItems: 'center',
        }}
      >
        {/* Left: Animated Hero Text & CTAs */}
        <motion.div
          initial="hidden"
          animate="visible"
          variants={{
            visible: { transition: { staggerChildren: 0.08 } },
          }}
          style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
        >
          <motion.span
            variants={fadeUp}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            style={{
              alignSelf: 'flex-start',
              padding: '6px 12px',
              borderRadius: 999,
              background: '#FFD447',
              color: '#141416',
              fontWeight: 800,
              fontSize: 11.5,
              letterSpacing: '0.05em',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <Sparkles size={13} /> YOUR FLAT. YOUR SPLIT. ZERO DRAMA.
          </motion.span>

          <motion.h1
            variants={fadeUp}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            style={{
              margin: 0,
              fontSize: 'clamp(28px, 4.4vw, 44px)',
              lineHeight: 1.08,
              fontWeight: 800,
              letterSpacing: '-0.03em',
            }}
          >
            Split flat rent, meals &amp; bills without the awkward math.
          </motion.h1>

          <motion.p
            variants={fadeUp}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="t-body"
            style={{
              margin: 0,
              color: 'var(--text-secondary)',
              fontSize: 15.5,
              lineHeight: 1.55,
            }}
          >
            PadPay brings roommates together in one shared hub: log rent and groceries,
            plan weekly meals, settle balances with minimum UPI transfers, and play
            casual room games together.
          </motion.p>

          <motion.div
            variants={fadeUp}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            style={{ display: 'flex', flexWrap: 'wrap', gap: 10, paddingTop: 4 }}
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
            >
              Log In
            </button>
            <button
              type="button"
              className="btn-pill btn-secondary"
              onClick={onOpenDownload}
            >
              <Download size={16} /> Install App
            </button>
          </motion.div>

          <motion.div
            variants={fadeUp}
            className="t-caption"
            style={{ display: 'flex', flexWrap: 'wrap', gap: 14, paddingTop: 4 }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <CheckCircle2 size={14} color="#16A34A" /> 100% Free
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <QrCode size={14} color="#FF6B35" /> Instant QR Room Join
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <ShieldCheck size={14} color="#7C6AE6" /> Private Flat Data
            </span>
          </motion.div>
        </motion.div>

        {/* Right: Floating Mobile App UI Showcase */}
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.55, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
          style={{ display: 'flex', justifyContent: 'center' }}
        >
          <motion.div
            animate={{ y: [0, -6, 0] }}
            transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
            style={{
              width: '100%',
              maxWidth: 320,
              borderRadius: 34,
              padding: 12,
              background: '#141416',
              boxShadow: '0 26px 54px rgba(20, 20, 22, 0.2)',
            }}
          >
            <div
              style={{
                borderRadius: 24,
                background: '#FAF8F5',
                color: '#141416',
                padding: 14,
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              {/* Mock Phone Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: 10.5, fontWeight: 700, color: '#6E6B64' }}>
                    Flat 4B • December
                  </div>
                  <div style={{ fontSize: 16, fontWeight: 800 }}>Hi, Faisal</div>
                </div>
                <span
                  style={{
                    padding: '4px 9px',
                    borderRadius: 999,
                    background: '#FFFFFF',
                    border: '1px solid rgba(20,20,22,0.08)',
                    fontSize: 11,
                    fontWeight: 800,
                  }}
                >
                  4 members
                </span>
              </div>

              {/* Mock Peach Total Card */}
              <div
                style={{
                  borderRadius: 20,
                  padding: 14,
                  background: 'linear-gradient(135deg, #FFC9A9 0%, #FFA97A 100%)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontWeight: 800 }}>
                  <span>Monthly Total</span>
                  <span
                    style={{
                      padding: '2px 8px',
                      borderRadius: 999,
                      background: '#141416',
                      color: '#FFFFFF',
                    }}
                  >
                    12 bills
                  </span>
                </div>
                <div style={{ fontSize: 26, fontWeight: 800, marginTop: 6 }}>₹18,400</div>
                <div style={{ fontSize: 11.5, fontWeight: 700, marginTop: 6 }}>
                  Per head: ₹4,600
                </div>
              </div>

              {/* Mock 2-Col Bento Row */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <div
                  style={{
                    borderRadius: 16,
                    padding: 11,
                    background: '#A7F3B5',
                  }}
                >
                  <div style={{ fontSize: 10.5, fontWeight: 800 }}>You get</div>
                  <div style={{ fontSize: 17, fontWeight: 800, marginTop: 4 }}>₹1,250</div>
                  <div style={{ fontSize: 10, fontWeight: 600, opacity: 0.78 }}>1 transfer due</div>
                </div>
                <div
                  style={{
                    borderRadius: 16,
                    padding: 11,
                    background: '#FFD447',
                  }}
                >
                  <div style={{ fontSize: 10.5, fontWeight: 800 }}>Today&apos;s Menu</div>
                  <div style={{ fontSize: 13, fontWeight: 800, marginTop: 4 }}>Poha &amp; Chai</div>
                  <div style={{ fontSize: 10, fontWeight: 600, opacity: 0.78 }}>Dinner: Paneer</div>
                </div>
              </div>

              {/* Mock Games Strip */}
              <div
                style={{
                  borderRadius: 16,
                  padding: '10px 12px',
                  background: '#C7B9FF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div style={{ fontSize: 12, fontWeight: 800 }}>Fun Room Games</div>
                  <div style={{ fontSize: 10.5, fontWeight: 600, opacity: 0.8 }}>
                    Tic Tac Toe • Memory Match
                  </div>
                </div>
                <span
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 999,
                    background: '#141416',
                    color: '#FFFFFF',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <ArrowUpRight size={14} />
                </span>
              </div>
            </div>
          </motion.div>
        </motion.div>
      </section>

      {/* Features Section */}
      <section id="features" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ textAlign: 'center' }}>
          <div className="t-caption" style={{ fontWeight: 800, letterSpacing: '0.06em' }}>
            FEATURES
          </div>
          <h2 className="t-title" style={{ margin: '4px 0 0', fontSize: 24 }}>
            Everything your shared flat needs
          </h2>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: 12,
          }}
        >
          {FEATURES.map((f, idx) => {
            const Icon = f.icon;
            return (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.38, delay: idx * 0.06 }}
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
                <div style={{ fontSize: 13, lineHeight: 1.45, fontWeight: 600, opacity: 0.84 }}>
                  {f.desc}
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* How to Use Section */}
      <section id="how-to-use" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ textAlign: 'center' }}>
          <div className="t-caption" style={{ fontWeight: 800, letterSpacing: '0.06em' }}>
            HOW TO USE
          </div>
          <h2 className="t-title" style={{ margin: '4px 0 0', fontSize: 24 }}>
            Up and running in 4 simple steps
          </h2>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
            gap: 12,
          }}
        >
          {STEPS.map((s, idx) => (
            <motion.div
              key={s.step}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.35, delay: idx * 0.06 }}
              className="card"
              style={{
                padding: 18,
                borderRadius: 22,
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <span
                style={{
                  alignSelf: 'flex-start',
                  padding: '4px 10px',
                  borderRadius: 999,
                  background: s.color,
                  color: '#141416',
                  fontWeight: 800,
                  fontSize: 12,
                }}
              >
                Step {s.step}
              </span>
              <div style={{ fontWeight: 800, fontSize: 15.5 }}>{s.title}</div>
              <div className="t-caption" style={{ fontSize: 13, lineHeight: 1.45 }}>
                {s.desc}
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* About App & Data Usage Transparency (Required for Google OAuth Homepage Review) */}
      <section
        id="about"
        className="card"
        aria-label="About PadPay and data usage"
        style={{
          padding: 22,
          borderRadius: 26,
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span
            style={{
              width: 38,
              height: 38,
              borderRadius: 12,
              background: '#A7F3B5',
              color: '#141416',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <ShieldCheck size={20} />
          </span>
          <div>
            <h2 className="t-section" style={{ margin: 0, fontSize: 18 }}>
              About PadPay &amp; How We Use Your Data
            </h2>
            <div className="t-caption">
              Built for flatmates, hostels, and shared apartments
            </div>
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: 12,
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
              <Lock size={14} /> Google Sign-In &amp; Authentication
            </strong>
            PadPay requests your name, email address, and basic profile via Google
            Sign-In solely to create and authenticate your account and connect you to your
            roommate group.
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
            <strong style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
              <Users size={14} /> Private Room Data Only
            </strong>
            Your expenses, meal logs, and settlements are visible only to members of
            your private room. PadPay never sells data, shows ads, or accesses Gmail,
            Contacts, or Google Drive.
          </div>
        </div>
      </section>

      {/* Interactive FAQ Accordion */}
      <section id="faq" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ textAlign: 'center' }}>
          <div className="t-caption" style={{ fontWeight: 800, letterSpacing: '0.06em' }}>
            FAQ
          </div>
          <h2 className="t-title" style={{ margin: '4px 0 0', fontSize: 24 }}>
            Common questions
          </h2>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={item.q}
                className="card"
                style={{ padding: 0, borderRadius: 18, overflow: 'hidden' }}
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  style={{
                    width: '100%',
                    padding: '14px 16px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    textAlign: 'left',
                    fontWeight: 800,
                    fontSize: 14.5,
                    color: 'var(--text-primary)',
                  }}
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    size={18}
                    style={{
                      flexShrink: 0,
                      transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                      transition: 'transform 180ms ease',
                    }}
                  />
                </button>
                {isOpen && (
                  <div
                    className="t-caption"
                    style={{
                      padding: '0 16px 14px',
                      fontSize: 13.5,
                      lineHeight: 1.5,
                    }}
                  >
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Rich Footer */}
      <footer
        style={{
          padding: '20px 16px',
          borderRadius: 24,
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 14,
          fontSize: 13,
          color: 'var(--text-secondary)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <img
            src="/icon.svg"
            alt="PadPay"
            width={28}
            height={28}
            style={{ borderRadius: 8 }}
          />
          <div>
            <strong style={{ color: 'var(--text-primary)' }}>PadPay</strong> - Split Rent &amp; Bills
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 16 }}>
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
