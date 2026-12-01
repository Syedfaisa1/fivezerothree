import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogIn,
  Mail,
  User,
  UserPlus,
} from 'lucide-react';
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
  signInWithMagicLink,
  signInWithPassword,
  signUpWithPassword,
  updateUserPassword,
} from '../lib/supabase';

export type AuthView = 'login' | 'signup' | 'forgot' | 'magic' | 'update-password';

interface AuthPagesProps {
  initialView?: AuthView;
  onLocalAuthenticated: (user: LocalAccount) => void;
  onPasswordUpdated?: () => void;
}

export const AuthPages: React.FC<AuthPagesProps> = ({
  initialView = 'login',
  onLocalAuthenticated,
  onPasswordUpdated,
}) => {
  const [view, setView] = useState<AuthView>(initialView);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [resetTargetEmail, setResetTargetEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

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
    if (!email.trim() || !email.includes('@')) {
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

    if (isSupabaseConfigured) {
      setBusy(true);
      const { error: err, data } = await signUpWithPassword(
        name.trim(),
        email.trim(),
        password
      );
      setBusy(false);
      if (err) {
        setError(err.message);
      } else if (!data?.session) {
        setInfo(`Confirmation email sent to ${email.trim()}. Verify to sign in.`);
      }
    } else {
      const res = localSignUp(name, email, password);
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
      setBusy(true);
      const { error: err } = await sendPasswordResetEmail(email.trim());
      setBusy(false);
      if (err) setError(err.message);
      else setInfo(`Password reset link sent to ${email.trim()}. Check your inbox.`);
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
        setInfo('Password updated! You can continue using RoomSplit.');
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

  const handleMagicLinkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();
    if (!email.trim()) {
      setError('Enter your email address.');
      return;
    }
    if (!isSupabaseConfigured) {
      setError('Connect Supabase in .env to send real Magic Link emails.');
      return;
    }
    setBusy(true);
    const { error: err } = await signInWithMagicLink(email.trim());
    setBusy(false);
    if (err) setError(err.message);
    else setInfo(`Magic link sent to ${email.trim()}. Tap the link in your email.`);
  };

  const handleGoogleClick = async () => {
    clearFeedback();
    if (!isSupabaseConfigured) {
      setError('Connect Supabase in .env to enable Google Sign-In.');
      return;
    }
    const { error: err } = await signInWithGoogle();
    if (err) setError(err.message);
  };

  const inputStyle: React.CSSProperties = {
    width: '100%',
    minHeight: 48,
    padding: '0 14px',
    borderRadius: 12,
    border: '1px solid var(--border)',
    background: 'var(--surface-subtle)',
    fontSize: 15,
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, paddingTop: 6 }}>
      {/* Hero Banner */}
      <div className="card-hero">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
          <span style={{ fontWeight: 700, fontSize: 12.5, letterSpacing: '0.04em' }}>
            ROOMSPLIT
          </span>
          <span
            style={{
              fontSize: 11.5,
              fontWeight: 600,
              padding: '2px 9px',
              borderRadius: 999,
              background: 'rgba(255,255,255,0.18)',
            }}
          >
            {isSupabaseConfigured ? 'Supabase Connected' : 'Local Auth Preview'}
          </span>
        </div>
        <h1 className="t-title" style={{ margin: 0, color: '#FFFFFF' }}>
          {view === 'login' && 'Welcome back'}
          {view === 'signup' && 'Create your account'}
          {view === 'forgot' && 'Reset password'}
          {view === 'magic' && 'Sign in with Magic Link'}
          {view === 'update-password' && 'Set new password'}
        </h1>
        <p style={{ margin: '6px 0 0', fontSize: 13.5, color: 'rgba(255,255,255,0.9)' }}>
          {view === 'login' && 'Sign in to split flat expenses & settle up.'}
          {view === 'signup' && 'Join your roommates or create a new flat.'}
          {view === 'forgot' && 'Enter your email to receive a password reset link.'}
          {view === 'magic' && 'We will email a one-tap sign-in link.'}
          {view === 'update-password' && 'Choose a strong password (min 6 characters).'}
        </p>
      </div>

      {/* Feedback Alerts */}
      {error && (
        <div role="alert" className="status-badge badge-owe" style={{ whiteSpace: 'normal', padding: '10px 12px' }}>
          {error}
        </div>
      )}
      {info && (
        <div role="status" className="status-badge badge-get" style={{ whiteSpace: 'normal', padding: '10px 12px' }}>
          <CheckCircle2 size={15} /> {info}
        </div>
      )}

      {/* LOGIN VIEW */}
      {view === 'login' && (
        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <form onSubmit={handleLoginSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span className="t-caption" style={{ fontWeight: 600 }}>Email</span>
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
                <span className="t-caption" style={{ fontWeight: 600 }}>Password</span>
                <button
                  type="button"
                  onClick={() => switchView('forgot')}
                  style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--primary-text)' }}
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
              <LogIn size={18} /> {busy ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="t-caption" style={{ textAlign: 'center' }}>or</div>

          <button type="button" className="btn-pill btn-secondary" onClick={handleGoogleClick}>
            Continue with Google
          </button>

          <button
            type="button"
            className="btn-sm-pill btn-secondary"
            onClick={() => switchView('magic')}
            style={{ width: '100%' }}
          >
            <Mail size={15} /> Sign in with Email Magic Link
          </button>

          <div style={{ textAlign: 'center', paddingTop: 4 }}>
            <span className="t-caption">New to RoomSplit? </span>
            <button
              type="button"
              onClick={() => switchView('signup')}
              style={{ fontSize: 13, fontWeight: 700, color: 'var(--primary-text)' }}
            >
              Create account
            </button>
          </div>
        </section>
      )}

      {/* SIGN UP VIEW */}
      {view === 'signup' && (
        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <form onSubmit={handleSignupSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span className="t-caption" style={{ fontWeight: 600 }}>Your Name</span>
              <div style={{ position: 'relative' }}>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your name"
                  style={inputStyle}
                />
              </div>
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span className="t-caption" style={{ fontWeight: 600 }}>Email</span>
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
              <span className="t-caption" style={{ fontWeight: 600 }}>Password (min 6 chars)</span>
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
              <span className="t-caption" style={{ fontWeight: 600 }}>Confirm Password</span>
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
              <UserPlus size={18} /> {busy ? 'Creating...' : 'Create Account'}
            </button>
          </form>

          <div style={{ textAlign: 'center', paddingTop: 4 }}>
            <span className="t-caption">Already have an account? </span>
            <button
              type="button"
              onClick={() => switchView('login')}
              style={{ fontSize: 13, fontWeight: 700, color: 'var(--primary-text)' }}
            >
              Sign in
            </button>
          </div>
        </section>
      )}

      {/* FORGOT PASSWORD VIEW */}
      {view === 'forgot' && (
        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <button
            type="button"
            onClick={() => switchView('login')}
            style={{
              alignSelf: 'flex-start',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 13,
              fontWeight: 600,
              color: 'var(--primary-text)',
            }}
          >
            <ArrowLeft size={16} /> Back to Sign In
          </button>

          <form onSubmit={handleForgotSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span className="t-caption" style={{ fontWeight: 600 }}>Account Email</span>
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

      {/* MAGIC LINK VIEW */}
      {view === 'magic' && (
        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <button
            type="button"
            onClick={() => switchView('login')}
            style={{
              alignSelf: 'flex-start',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 13,
              fontWeight: 600,
              color: 'var(--primary-text)',
            }}
          >
            <ArrowLeft size={16} /> Back to Password Sign In
          </button>

          <form onSubmit={handleMagicLinkSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span className="t-caption" style={{ fontWeight: 600 }}>Email</span>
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
              <Mail size={17} /> {busy ? 'Sending...' : 'Send Magic Link'}
            </button>
          </form>
        </section>
      )}

      {/* UPDATE / SET NEW PASSWORD VIEW */}
      {view === 'update-password' && (
        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <User size={16} color="var(--primary-text)" />
            <span className="t-caption">
              {resetTargetEmail || email || 'Update your account password'}
            </span>
          </div>

          <form onSubmit={handleUpdatePasswordSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span className="t-caption" style={{ fontWeight: 600 }}>New Password (min 6 chars)</span>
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
              <span className="t-caption" style={{ fontWeight: 600 }}>Confirm New Password</span>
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
            Back to Sign In
          </button>
        </section>
      )}
    </div>
  );
};
