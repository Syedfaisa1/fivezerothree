import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogIn,
  QrCode,
  User,
  UserPlus,
} from 'lucide-react';
import {
  getEmailRateStatus,
  markEmailRateLimited,
  recordAuthEmailSent,
  setGmailReminderPending,
} from '../lib/emailRateLimit';
import {
  localCheckEmailExists,
  localResetPassword,
  localSignIn,
  localSignUp,
  LocalAccount,
} from '../lib/localAuth';
import {
  isSupabaseConfigured,
  sendPasswordResetEmail,
  signInWithGoogle,
  signInWithPassword,
  signUpWithPassword,
  updateUserPassword,
} from '../lib/supabase';
import { MascotTrio, PeekingEyesMascot } from './PlayfulMascot';

export type AuthView = 'login' | 'signup' | 'forgot' | 'update-password';

interface AuthPagesProps {
  initialView?: AuthView;
  inviteContext?: { roomName?: string; memberName?: string } | null;
  onSaveInviteName?: (name: string) => void;
  onLocalAuthenticated: (user: LocalAccount) => void;
  onPasswordUpdated?: () => void;
  onOpenQrScanner?: () => void;
}

export const AuthPages: React.FC<AuthPagesProps> = ({
  initialView = 'login',
  inviteContext = null,
  onSaveInviteName,
  onLocalAuthenticated,
  onPasswordUpdated,
  onOpenQrScanner,
}) => {
  const [view, setView] = useState<AuthView>(inviteContext ? 'signup' : initialView);
  const [name, setName] = useState(inviteContext?.memberName || '');
  const prefilledInviteNameRef = useRef(inviteContext?.memberName || '');
  const hasEditedNameRef = useRef(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [resetTargetEmail, setResetTargetEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  useEffect(() => {
    if (!inviteContext) return;
    if (
      inviteContext.memberName &&
      inviteContext.memberName !== prefilledInviteNameRef.current &&
      !hasEditedNameRef.current
    ) {
      prefilledInviteNameRef.current = inviteContext.memberName;
      setName(inviteContext.memberName);
    }
    setView((prev) => (prev === 'login' ? 'signup' : prev));
  }, [inviteContext]);

  const clearFeedback = () => {
    setError('');
    setInfo('');
  };

  const switchView = (next: AuthView) => {
    clearFeedback();
    setPassword('');
    setConfirmPassword('');
    setView(next);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();
    if (!email.trim() || !password) {
      setError('Enter both email and password.');
      return;
    }

    if (isSupabaseConfigured) {
      setBusy(true);
      const { error: err } = await signInWithPassword(email.trim(), password);
      setBusy(false);
      if (err) setError(err.message);
    } else {
      const res = localSignIn(email, password);
      if (res.error) setError(res.error);
      else if (res.user) onLocalAuthenticated(res.user);
    }
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();
    if (!name.trim()) {
      setError('Enter your name.');
      return;
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    if (inviteContext) {
      onSaveInviteName?.(name.trim());
    }

    if (isSupabaseConfigured) {
      setBusy(true);
      const { error: err, data } = await signUpWithPassword(
        name.trim(),
        trimmedEmail,
        password
      );
      setBusy(false);
      if (err) {
        if (/rate limit|over_email_send_rate_limit|429/i.test(err.message)) {
          const updated = markEmailRateLimited();
          setGmailReminderPending(trimmedEmail);
          setError(
            `Supabase blocked signup because "Confirm email" is ON and hit its 2/hr email limit (~${updated.waitMinutes} min left). Turn OFF "Confirm email" in Supabase Auth settings so roommates join immediately.`
          );
        } else {
          setError(err.message);
        }
      } else {
        recordAuthEmailSent();
        if (!data?.session) {
          setGmailReminderPending(trimmedEmail);
          setInfo(`Confirmation email sent to ${trimmedEmail}. Verify to sign in.`);
        } else {
          setGmailReminderPending(null);
        }
      }
    } else {
      const res = localSignUp(name, trimmedEmail, password);
      if (res.error) setError(res.error);
      else if (res.user) onLocalAuthenticated(res.user);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();
    if (!email.trim()) {
      setError('Enter your email address.');
      return;
    }

    if (isSupabaseConfigured) {
      const rate = getEmailRateStatus();
      if (rate.isLimited) {
        setError(
          `Hourly email limit reached (2/hr). Please wait ~${rate.waitMinutes} min before sending another reset link.`
        );
        return;
      }

      setBusy(true);
      const { error: err } = await sendPasswordResetEmail(email.trim());
      setBusy(false);
      if (err) {
        if (/rate limit|over_email_send_rate_limit|429/i.test(err.message)) {
          const updated = markEmailRateLimited();
          setError(`Supabase 2/hr email limit reached. Try again in ~${updated.waitMinutes} min.`);
        } else {
          setError(err.message);
        }
      } else {
        recordAuthEmailSent();
        setInfo(`Password reset link sent to ${email.trim()}. Check your inbox.`);
      }
    } else {
      if (!localCheckEmailExists(email)) {
        setError('No local account found for this email.');
        return;
      }
      setResetTargetEmail(email.trim());
      setInfo(`Reset link ready for ${email.trim()}.`);
    }
  };

  const handleUpdatePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();
    if (password.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    if (isSupabaseConfigured) {
      setBusy(true);
      const { error: err } = await updateUserPassword(password);
      setBusy(false);
      if (err) setError(err.message);
      else {
        setInfo('Password updated! You can continue using PadPay.');
        onPasswordUpdated?.();
      }
    } else {
      const target = resetTargetEmail || email.trim();
      const res = localResetPassword(target, password);
      if (!res.ok) {
        setError(res.error || 'Could not update password.');
        return;
      }
      setInfo('Password updated! Sign in with your new password.');
      setView('login');
      setPassword('');
      setConfirmPassword('');
    }
  };

  const handleGoogleClick = async () => {
    clearFeedback();
    if (!isSupabaseConfigured) {
      setError('Connect Supabase in .env to enable Google Sign-In.');
      return;
    }
    if (inviteContext && name.trim()) {
      onSaveInviteName?.(name.trim());
    }
    setBusy(true);
    const { error: err } = await signInWithGoogle();
    if (err) {
      setBusy(false);
      setError(err.message);
    }
  };

  const inputStyle: React.CSSProperties = {
    width: '100%',
    minHeight: 48,
    padding: '0 14px',
    borderRadius: 14,
    border: '1.5px solid var(--border)',
    background: 'var(--surface-subtle)',
    fontSize: 15,
  };

  return (
    <div className="auth-split-shell">
      {/* Playful Bento Hero Card */}
      <div
        className="card auth-hero-card"
        style={{
          padding: '16px 18px 0',
          borderRadius: 26,
          overflow: 'hidden',
          background: 'var(--surface)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          gap: 10,
        }}
      >
        <div className="auth-desktop-brand">
          <img
            src="/icon.svg"
            alt="PadPay"
            width={28}
            height={28}
            style={{ borderRadius: 8, flexShrink: 0 }}
          />
          <span>PadPay</span>
        </div>

        <div
          className="auth-hero-center"
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <div
            className="auth-mobile-only"
            style={{
              width: '100%',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            <span
              style={{
                fontWeight: 800,
                fontSize: 12,
                letterSpacing: '0.06em',
                padding: '4px 12px',
                borderRadius: 999,
                background: '#FFD447',
                color: '#141416',
              }}
            >
              PADPAY
            </span>
          </div>

          <img
            src="/icon.svg"
            alt="PadPay logo"
            className="auth-hero-logo"
            width={56}
            height={56}
            style={{
              borderRadius: 16,
              boxShadow: '0 8px 20px rgba(0, 0, 0, 0.08)',
            }}
          />

          <MascotTrio size={36} />

          <div className="auth-mobile-only">
            <h1 className="t-title" style={{ margin: 0, fontSize: 25 }}>
              {view === 'login' && 'Welcome back'}
              {view === 'signup' &&
                (inviteContext
                  ? `Join ${inviteContext.roomName || 'your room'}`
                  : 'Create your account')}
              {view === 'forgot' && 'Reset password'}
              {view === 'update-password' && 'Set new password'}
            </h1>
            <p className="t-caption" style={{ margin: '4px 0 0' }}>
              {view === 'login' && 'Your flat. Your split. Zero drama.'}
              {view === 'signup' &&
                (inviteContext
                  ? 'Review or rename your name, then set a password to join.'
                  : 'Join your roommates or create a new flat.')}
              {view === 'forgot' && 'Enter your email for a password reset link.'}
              {view === 'update-password' && 'Choose a strong password (min 6 characters).'}
            </p>
          </div>
        </div>

        <div className="auth-desktop-editorial">
          <div className="auth-desktop-eyebrow">Split rent &amp; bills effortlessly</div>
          <h2 className="auth-desktop-headline">
            Your flat. Your split. Zero drama.
          </h2>
          <p className="auth-desktop-sub">
            Track shared expenses, daily meals, and settle up in seconds with your roommates.
          </p>
        </div>

        <div className="auth-hero-mascot" style={{ marginTop: 2, lineHeight: 0 }}>
          <PeekingEyesMascot width={116} />
        </div>
      </div>

      <div className="auth-form-col">
      <div className="auth-desktop-header">
        <img
          src="/icon.svg"
          alt=""
          width={36}
          height={36}
          style={{ borderRadius: 10 }}
        />
        <h1 className="t-title" style={{ margin: 0, fontSize: 24 }}>
          {view === 'login' && 'Welcome back'}
          {view === 'signup' &&
            (inviteContext
              ? `Join ${inviteContext.roomName || 'your room'}`
              : 'Create your account')}
          {view === 'forgot' && 'Reset password'}
          {view === 'update-password' && 'Set new password'}
        </h1>
        <p className="t-caption" style={{ margin: 0 }}>
          {view === 'login' && 'Enter your details below to continue.'}
          {view === 'signup' &&
            (inviteContext
              ? 'Review or rename your name, then set a password to join.'
              : 'Join your roommates or create a new flat.')}
          {view === 'forgot' && 'Enter your email for a password reset link.'}
          {view === 'update-password' && 'Choose a strong password (min 6 characters).'}
        </p>
      </div>
      {/* Feedback Alerts */}
      {error && (
        <div role="alert" className="status-badge badge-owe" style={{ whiteSpace: 'normal', padding: '10px 14px', borderRadius: 14 }}>
          {error}
        </div>
      )}
      {info && (
        <div role="status" className="status-badge badge-get" style={{ whiteSpace: 'normal', padding: '10px 14px', borderRadius: 14 }}>
          <CheckCircle2 size={15} /> {info}
        </div>
      )}

      {/* LOGIN VIEW */}
      {view === 'login' && (
        <section className="card auth-form-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <form onSubmit={handleLoginSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span className="t-caption" style={{ fontWeight: 700 }}>Email</span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                style={inputStyle}
              />
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="t-caption" style={{ fontWeight: 700 }}>Password</span>
                <button
                  type="button"
                  onClick={() => switchView('forgot')}
                  style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--accent-orange)' }}
                >
                  Forgot password?
                </button>
              </div>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  style={{ ...inputStyle, paddingRight: 46 }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  style={{
                    position: 'absolute',
                    right: 4,
                    top: 0,
                    height: 48,
                    width: 44,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--text-secondary)',
                  }}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </label>

            <button type="submit" className="btn-pill btn-primary" disabled={busy}>
              <LogIn size={18} /> {busy ? 'Logging in...' : 'Log In'}
            </button>
          </form>

          <div className="t-caption" style={{ textAlign: 'center' }}>or</div>

          <button
            type="button"
            className="btn-pill"
            disabled={busy}
            onClick={handleGoogleClick}
            style={{ background: '#C7B9FF', color: '#141416', width: '100%' }}
          >
            Continue with Google
          </button>

          {onOpenQrScanner && (
            <button
              type="button"
              className="btn-sm-pill"
              onClick={onOpenQrScanner}
              style={{ width: '100%', background: '#FFD447', color: '#141416' }}
            >
              <QrCode size={16} /> Join Room via QR Scanner
            </button>
          )}

          <div style={{ textAlign: 'center', paddingTop: 4 }}>
            <span className="t-caption">New to PadPay? </span>
            <button
              type="button"
              onClick={() => switchView('signup')}
              style={{ fontSize: 13.5, fontWeight: 800, color: 'var(--accent-orange)' }}
            >
              Create account
            </button>
          </div>
        </section>
      )}

      {/* SIGN UP VIEW */}
      {view === 'signup' && (
        <section className="card auth-form-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <form onSubmit={handleSignupSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span className="t-caption" style={{ fontWeight: 700 }}>Your Name</span>
              <input
                type="text"
                required
                autoComplete={inviteContext ? 'off' : 'name'}
                value={name}
                onChange={(e) => {
                  hasEditedNameRef.current = true;
                  setName(e.target.value);
                }}
                placeholder="Enter your name"
                style={inputStyle}
              />
              {inviteContext && (
                <span className="t-caption" style={{ fontSize: 11.5 }}>
                  Auto-filled by admin. You can rename it before joining.
                </span>
              )}
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span className="t-caption" style={{ fontWeight: 700 }}>Email</span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                style={inputStyle}
              />
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span className="t-caption" style={{ fontWeight: 700 }}>Password (min 6 chars)</span>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  style={{ ...inputStyle, paddingRight: 46 }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  style={{
                    position: 'absolute',
                    right: 4,
                    top: 0,
                    height: 48,
                    width: 44,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--text-secondary)',
                  }}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span className="t-caption" style={{ fontWeight: 700 }}>Confirm Password</span>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                style={inputStyle}
              />
            </label>

            <button type="submit" className="btn-pill btn-primary" disabled={busy}>
              <UserPlus size={18} />{' '}
              {busy ? 'Joining...' : inviteContext ? 'Join Room' : 'Create Account'}
            </button>
          </form>

          <div className="t-caption" style={{ textAlign: 'center' }}>or</div>

          <button
            type="button"
            className="btn-pill"
            disabled={busy}
            onClick={handleGoogleClick}
            style={{ background: '#C7B9FF', color: '#141416', width: '100%' }}
          >
            Continue with Google
          </button>

          <div style={{ textAlign: 'center', paddingTop: 4 }}>
            <span className="t-caption">Already have an account? </span>
            <button
              type="button"
              onClick={() => switchView('login')}
              style={{ fontSize: 13.5, fontWeight: 800, color: 'var(--accent-orange)' }}
            >
              Log in
            </button>
          </div>
        </section>
      )}

      {/* FORGOT PASSWORD VIEW */}
      {view === 'forgot' && (
        <section className="card auth-form-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <button
            type="button"
            onClick={() => switchView('login')}
            style={{
              alignSelf: 'flex-start',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 13,
              fontWeight: 700,
            }}
          >
            <ArrowLeft size={16} /> Back to Log In
          </button>

          <form onSubmit={handleForgotSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span className="t-caption" style={{ fontWeight: 700 }}>Account Email</span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                style={inputStyle}
              />
            </label>

            <button type="submit" className="btn-pill btn-primary" disabled={busy}>
              <KeyRound size={17} /> {busy ? 'Sending...' : 'Send Reset Link'}
            </button>
          </form>

          {!isSupabaseConfigured && resetTargetEmail && (
            <button
              type="button"
              className="btn-pill btn-secondary"
              onClick={() => switchView('update-password')}
            >
              <Lock size={16} /> Open Reset Password Form
            </button>
          )}
        </section>
      )}

      {/* UPDATE / SET NEW PASSWORD VIEW */}
      {view === 'update-password' && (
        <section className="card auth-form-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <User size={16} />
            <span className="t-caption">
              {resetTargetEmail || email || 'Update your account password'}
            </span>
          </div>

          <form onSubmit={handleUpdatePasswordSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span className="t-caption" style={{ fontWeight: 700 }}>New Password (min 6 chars)</span>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                style={inputStyle}
              />
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span className="t-caption" style={{ fontWeight: 700 }}>Confirm New Password</span>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                style={inputStyle}
              />
            </label>
            <button type="submit" className="btn-pill btn-primary" disabled={busy}>
              <Lock size={17} /> {busy ? 'Updating...' : 'Update Password'}
            </button>
          </form>

          <button
            type="button"
            className="btn-sm-pill btn-secondary"
            onClick={() => switchView('login')}
          >
            Back to Log In
          </button>
        </section>
      )}

      <div
        className="t-caption"
        style={{
          textAlign: 'center',
          fontSize: 12,
          paddingBottom: 6,
          display: 'flex',
          justifyContent: 'center',
          gap: 10,
        }}
      >
        <a
          href="/privacy.html"
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: 'var(--text-secondary)', textDecoration: 'underline' }}
        >
          Privacy Policy
        </a>
        <span>•</span>
        <a
          href="/terms.html"
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: 'var(--text-secondary)', textDecoration: 'underline' }}
        >
          Terms of Service
        </a>
      </div>
      </div>
    </div>
  );
};
