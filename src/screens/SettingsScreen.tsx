import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Cloud,
  Coins,
  Copy,
  Download,
  Globe,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  Moon,
  Plus,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  Tag,
  User,
} from 'lucide-react';
import {
  getEmailRateStatus,
  getGmailReminderPending,
  markEmailRateLimited,
  recordAuthEmailSent,
  setGmailReminderPending,
} from '../lib/emailRateLimit';
import { localResetPassword } from '../lib/localAuth';
import {
  disableRoomPush,
  enableRoomPush,
  getExistingPushSubscription,
  isPushSupported,
  isVapidConfigured,
} from '../lib/pushNotifications';
import {
  enrollTotpFactor,
  getMfaStatus,
  isSupabaseConfigured,
  supabase,
  TotpFactorSummary,
  unenrollTotpFactor,
  updateUserPassword,
  verifyTotpCode,
} from '../lib/supabase';
import {
  AppSettings,
  CategoryId,
  CurrencyCode,
  LanguageCode,
  RoomSplitState,
  SplitType,
  ThemeMode,
} from '../types';
import { SPLIT_TYPE_LABELS } from '../utils/format';
import { BottomSheet } from '../components/BottomSheet';

interface SettingsScreenProps {
  state: RoomSplitState;
  userEmail?: string;
  userName?: string;
  offlineQueueCount: number;
  onBack: () => void;
  onOpenInstallGuide: () => void;
  onOpenTour?: () => void;
  onUpdateRoomName: (name: string) => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onToggleCategory: (catId: CategoryId) => void;
  onAddCustomCategory: (name: string) => void;
  onLogout: () => void;
  onResetApp: () => void;
  onDeleteAccount?: () => Promise<void> | void;
  onNotify: (msg: string) => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  state,
  userEmail,
  userName,
  offlineQueueCount,
  onBack,
  onOpenInstallGuide,
  onOpenTour,
  onUpdateRoomName,
  onUpdateSettings,
  onToggleCategory,
  onAddCustomCategory,
  onLogout,
  onResetApp,
  onDeleteAccount,
  onNotify,
}) => {
  const { settings } = state;
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [pushEnabled, setPushEnabled] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);
  const pushSupported = isPushSupported();
  const vapidReady = isVapidConfigured();

  useEffect(() => {
    let active = true;
    getExistingPushSubscription().then((sub) => {
      if (active) setPushEnabled(Boolean(sub));
    });
    return () => {
      active = false;
    };
  }, []);
  const [newCat, setNewCat] = useState('');
  const [pendingGmail, setPendingGmail] = useState<string | null>(() => getGmailReminderPending());
  const [gmailInput, setGmailInput] = useState<string>(() => {
    const saved = getGmailReminderPending();
    if (saved && saved !== 'add-gmail') return saved;
    if (userEmail && !userEmail.endsWith('@roomsplit.app')) return userEmail;
    return '';
  });
  const [gmailBusy, setGmailBusy] = useState(false);
  const [rateStatus, setRateStatus] = useState(() => getEmailRateStatus());

  useEffect(() => {
    const id = window.setInterval(() => setRateStatus(getEmailRateStatus()), 30000);
    return () => window.clearInterval(id);
  }, []);
  const [roomInput, setRoomInput] = useState(state.room.name);
  const [pwSheetOpen, setPwSheetOpen] = useState(false);
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwError, setPwError] = useState('');

  // Authenticator App (TOTP 2FA) state
  const [mfaFactors, setMfaFactors] = useState<TotpFactorSummary[]>([]);
  const [mfaSheetOpen, setMfaSheetOpen] = useState(false);
  const [enrollData, setEnrollData] = useState<{
    factorId: string;
    qrCode: string;
    secret: string;
  } | null>(null);
  const [totpCode, setTotpCode] = useState('');
  const [mfaError, setMfaError] = useState('');
  const [mfaBusy, setMfaBusy] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    getMfaStatus().then((res) => setMfaFactors(res.verifiedFactors));
  }, []);

  const handleCopyInvite = () => {
    navigator.clipboard?.writeText(state.room.inviteCode).catch(() => undefined);
    onNotify(`Copied room code ${state.room.inviteCode}`);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError('');
    if (newPw.length < 6) {
      setPwError('Password must be at least 6 characters.');
      return;
    }
    if (newPw !== confirmPw) {
      setPwError('Passwords do not match.');
      return;
    }
    if (isSupabaseConfigured) {
      const { error } = await updateUserPassword(newPw);
      if (error) {
        setPwError(error.message);
        return;
      }
    } else if (userEmail) {
      const res = localResetPassword(userEmail, newPw);
      if (!res.ok) {
        setPwError(res.error || 'Could not update password.');
        return;
      }
    }
    setPwSheetOpen(false);
    setNewPw('');
    setConfirmPw('');
    onNotify('Password updated');
  };

  const handleStartMfaEnroll = async () => {
    setMfaError('');
    setTotpCode('');
    setMfaSheetOpen(true);
    if (!isSupabaseConfigured) return;
    setMfaBusy(true);
    const res = await enrollTotpFactor();
    setMfaBusy(false);
    if ('error' in res && res.error) {
      setMfaError(res.error.message);
    } else if ('factorId' in res && res.factorId) {
      setEnrollData({
        factorId: res.factorId,
        qrCode: res.qrCode,
        secret: res.secret,
      });
    }
  };

  const handleVerifyEnroll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enrollData) return;
    const cleaned = totpCode.replace(/\s+/g, '');
    if (cleaned.length !== 6) {
      setMfaError('Enter the 6-digit code from Google Authenticator.');
      return;
    }
    setMfaBusy(true);
    setMfaError('');
    const { error } = await verifyTotpCode(enrollData.factorId, cleaned);
    setMfaBusy(false);
    if (error) {
      setMfaError(error.message);
      return;
    }
    const status = await getMfaStatus();
    setMfaFactors(status.verifiedFactors);
    setMfaSheetOpen(false);
    setEnrollData(null);
    setTotpCode('');
    onNotify('Authenticator App 2FA enabled!');
  };

  const handleDisableMfa = async (factorId: string) => {
    setMfaBusy(true);
    const { error } = await unenrollTotpFactor(factorId);
    setMfaBusy(false);
    if (error) {
      onNotify(error.message);
      return;
    }
    setMfaFactors([]);
    onNotify('Authenticator App 2FA disabled');
  };

  const hasMfa = mfaFactors.length > 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <header className="sub-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button type="button" className="icon-btn-48" onClick={onBack} aria-label="Back to More">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="t-title" style={{ margin: 0 }}>
              Settings
            </h1>
            <div className="t-caption">Account, security &amp; flat preferences</div>
          </div>
        </div>
      </header>

      {/* Account & Logout Card */}
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span
              style={{
                width: 38,
                height: 38,
                borderRadius: 999,
                background: 'var(--primary-soft)',
                color: '#141416',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <User size={18} />
            </span>
            <div>
              <div style={{ fontWeight: 700, fontSize: 15 }}>{userName || 'Signed-in User'}</div>
              <div className="t-caption">{userEmail || 'Local account'}</div>
            </div>
          </div>
          <span className="status-badge badge-get">Active</span>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className="btn-pill btn-secondary"
            style={{ flex: 1, minHeight: 44, fontSize: 13.5 }}
            onClick={() => {
              setPwError('');
              setPwSheetOpen(true);
            }}
          >
            <Lock size={15} /> Password
          </button>
          <button
            type="button"
            className="btn-pill btn-secondary"
            style={{ flex: 1, minHeight: 44, fontSize: 13.5, color: 'var(--owe-text)' }}
            onClick={onLogout}
          >
            <LogOut size={15} /> Log out
          </button>
        </div>

        {isSupabaseConfigured && (
          <div
            style={{
              padding: 10,
              borderRadius: 14,
              background: pendingGmail && !rateStatus.isLimited ? 'var(--get-bg)' : 'var(--surface-subtle)',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 700 }}>
                <Mail size={15} /> Recovery Gmail
              </span>
              <span className="t-caption" style={{ fontWeight: 700 }}>
                {rateStatus.isLimited
                  ? `Limit full (~${rateStatus.waitMinutes}m left)`
                  : `${rateStatus.remaining}/2 free this hr`}
              </span>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <input
                type="email"
                value={gmailInput}
                onChange={(e) => setGmailInput(e.target.value)}
                placeholder="yourname@gmail.com"
                aria-label="Recovery Gmail address"
                style={{
                  flex: 1,
                  minHeight: 40,
                  padding: '0 10px',
                  borderRadius: 10,
                  border: '1px solid var(--border)',
                  background: 'var(--surface)',
                  fontSize: 13.5,
                }}
              />
              <button
                type="button"
                className="btn-sm-pill btn-primary"
                disabled={gmailBusy || rateStatus.isLimited}
                onClick={async () => {
                  const target = gmailInput.trim();
                  if (!target || !target.includes('@')) {
                    onNotify('Enter a valid Gmail address');
                    return;
                  }
                  const status = getEmailRateStatus();
                  if (status.isLimited) {
                    setRateStatus(status);
                    onNotify(`Email limit reached (2/hr). Try in ~${status.waitMinutes}m`);
                    return;
                  }
                  if (!supabase) return;
                  setGmailBusy(true);
                  const { error: err } = await supabase.auth.updateUser({ email: target });
                  setGmailBusy(false);
                  if (err) {
                    if (/rate limit|over_email_send_rate_limit|429/i.test(err.message)) {
                      setRateStatus(markEmailRateLimited());
                      onNotify('2/hr email limit reached. Try after reset');
                    } else {
                      onNotify(err.message);
                    }
                    return;
                  }
                  setRateStatus(recordAuthEmailSent());
                  setGmailReminderPending(null);
                  setPendingGmail(null);
                  onNotify(`Verification email sent to ${target}`);
                }}
              >
                {gmailBusy ? 'Sending...' : rateStatus.isLimited ? `Wait ${rateStatus.waitMinutes}m` : 'Verify'}
              </button>
            </div>
          </div>
        )}
      </section>

      <div className="settings-auth-install-grid">
        {/* Security: Authenticator App (TOTP 2FA) */}
        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <ShieldCheck size={18} color={hasMfa ? 'var(--get-text)' : 'var(--text-primary)'} />
              <div>
                <div style={{ fontWeight: 700, fontSize: 15 }}>Authenticator App (2FA)</div>
                <div className="t-caption">
                  {hasMfa
                    ? 'Protected with Google Authenticator / Authy'
                    : 'Free 6-digit code lock on sign-in'}
                </div>
              </div>
            </div>
            <span className={`status-badge ${hasMfa ? 'badge-get' : 'badge-pending'}`}>
              {hasMfa ? 'ON' : 'OFF'}
            </span>
          </div>

          {hasMfa ? (
            <button
              type="button"
              className="btn-sm-pill btn-secondary"
              disabled={mfaBusy}
              style={{ color: 'var(--owe-text)', width: '100%' }}
              onClick={() => handleDisableMfa(mfaFactors[0].id)}
            >
              Disable Authenticator App
            </button>
          ) : (
            <button
              type="button"
              className="btn-pill"
              onClick={handleStartMfaEnroll}
              style={{ width: '100%', background: '#C7B9FF', color: '#141416' }}
            >
              <ShieldCheck size={17} /> Enable Authenticator App (Free)
            </button>
          )}
        </section>

        <div className="settings-install-stack">
          {/* Install on Mobile */}
          <button
            type="button"
            className="btn-pill"
            onClick={onOpenInstallGuide}
            style={{ width: '100%', background: '#FFD447', color: '#141416' }}
          >
            <Download size={18} /> Install PadPay on Phone
          </button>

          {onOpenTour && (
            <button
              type="button"
              className="btn-pill btn-secondary"
              onClick={onOpenTour}
              style={{ width: '100%' }}
            >
              View Welcome Onboarding
            </button>
          )}
        </div>
      </div>

      {/* Room & Supabase Sync Card */}
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 700 }}>
            <KeyRound size={17} />
            Room code
          </span>
          <button
            type="button"
            onClick={handleCopyInvite}
            style={{
              minHeight: 34,
              padding: '4px 10px',
              borderRadius: 999,
              background: '#A7F3B5',
              color: '#141416',
              fontWeight: 800,
              fontSize: 12.5,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
            }}
          >
            {state.room.inviteCode} <Copy size={13} />
          </button>
        </div>

        <div style={{ display: 'flex', gap: 6 }}>
          <input
            type="text"
            value={roomInput}
            onChange={(e) => setRoomInput(e.target.value)}
            placeholder="Room name"
            aria-label="Room name"
            style={{
              flex: 1,
              minHeight: 40,
              padding: '0 10px',
              borderRadius: 10,
              border: '1px solid var(--border)',
              background: 'var(--surface-subtle)',
            }}
          />
          <button
            type="button"
            className="btn-sm-pill btn-secondary"
            onClick={() => {
              if (roomInput.trim()) onUpdateRoomName(roomInput.trim());
            }}
          >
            Rename
          </button>
        </div>

        <div
          style={{
            padding: '8px 10px',
            borderRadius: 12,
            background: 'var(--surface-subtle)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: 12.5,
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Cloud size={15} />
            {isSupabaseConfigured ? 'Supabase Realtime connected' : 'Local offline storage active'}
          </span>
          <span className="t-caption">{offlineQueueCount} queued</span>
        </div>
      </section>

      {/* Room Push Notifications */}
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Bell size={18} color={pushEnabled ? 'var(--get-text)' : 'var(--text-primary)'} />
            <div>
              <div style={{ fontWeight: 700, fontSize: 15 }}>Push Notifications</div>
              <div className="t-caption">
                Get alerts when roommates add bills, meals, or settle up
              </div>
            </div>
          </div>
          <span className={`status-badge ${pushEnabled ? 'badge-get' : 'badge-pending'}`}>
            {pushEnabled ? 'ON' : 'OFF'}
          </span>
        </div>

        {!pushSupported ? (
          <div className="t-caption" style={{ color: 'var(--text-secondary)' }}>
            On iPhone/iPad, tap <strong>Share → Add to Home Screen</strong> first (iOS 16.4+) to enable push notifications.
          </div>
        ) : (
          <button
            type="button"
            className="btn-sm-pill btn-secondary"
            disabled={pushBusy || !isSupabaseConfigured}
            style={{ width: '100%', fontWeight: 700 }}
            onClick={async () => {
              setPushBusy(true);
              try {
                if (pushEnabled) {
                  const res = await disableRoomPush();
                  if (res.error) onNotify(res.error);
                  else {
                    setPushEnabled(false);
                    onNotify('Push notifications turned off');
                  }
                } else {
                  const res = await enableRoomPush(state.room.id);
                  if (res.error) onNotify(res.error);
                  else {
                    setPushEnabled(true);
                    onNotify('Push notifications enabled!');
                  }
                }
              } finally {
                setPushBusy(false);
              }
            }}
          >
            {pushBusy
              ? 'Updating...'
              : !vapidReady
              ? 'Configure VITE_VAPID_PUBLIC_KEY to enable'
              : pushEnabled
              ? 'Turn Off Notifications'
              : 'Enable Room Notifications'}
          </button>
        )}
      </section>

      {/* Theme, Currency, Language, Split Default */}
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
            {settings.theme === 'dark' ? <Moon size={17} /> : <Sun size={17} />}
            Theme
          </span>
          <div style={{ display: 'flex', gap: 4 }}>
            {(['light', 'dark', 'system'] as ThemeMode[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => onUpdateSettings({ theme: t })}
                style={{
                  minHeight: 36,
                  padding: '4px 10px',
                  borderRadius: 999,
                  fontSize: 12,
                  fontWeight: 700,
                  textTransform: 'capitalize',
                  background: settings.theme === t ? 'var(--primary)' : 'var(--surface-subtle)',
                  color: settings.theme === t ? 'var(--on-primary)' : 'var(--text-primary)',
                }}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
            <Coins size={17} />
            Currency
          </span>
          <select
            aria-label="Currency"
            value={settings.currency}
            onChange={(e) => onUpdateSettings({ currency: e.target.value as CurrencyCode })}
            style={{
              height: 40,
              padding: '0 10px',
              borderRadius: 10,
              border: '1px solid var(--border)',
              background: 'var(--surface-subtle)',
              fontWeight: 600,
              lineHeight: '40px',
            }}
          >
            <option value="INR">INR (₹)</option>
            <option value="USD">USD ($)</option>
            <option value="EUR">EUR (€)</option>
            <option value="GBP">GBP (£)</option>
          </select>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
            <Globe size={17} />
            Language
          </span>
          <select
            aria-label="Language"
            value={settings.language}
            onChange={(e) => onUpdateSettings({ language: e.target.value as LanguageCode })}
            style={{
              height: 40,
              padding: '0 10px',
              borderRadius: 10,
              border: '1px solid var(--border)',
              background: 'var(--surface-subtle)',
              fontWeight: 600,
              lineHeight: '40px',
            }}
          >
            <option value="en">English</option>
            <option value="hi">हिन्दी (Hindi)</option>
            <option value="te">తెలుగు (Telugu)</option>
          </select>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
            <SlidersHorizontal size={17} />
            Split default
          </span>
          <select
            aria-label="Default split type"
            value={settings.defaultSplit}
            onChange={(e) => onUpdateSettings({ defaultSplit: e.target.value as SplitType })}
            style={{
              height: 40,
              padding: '0 10px',
              borderRadius: 10,
              border: '1px solid var(--border)',
              background: 'var(--surface-subtle)',
              fontWeight: 600,
              lineHeight: '40px',
            }}
          >
            {(['equal', 'selected', 'meals'] as SplitType[]).map((st) => (
              <option key={st} value={st}>
                {SPLIT_TYPE_LABELS[st]}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* Categories & Custom Categories */}
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Tag size={16} />
          <h2 className="t-section" style={{ margin: 0 }}>
            Categories
          </h2>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {state.categories.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => onToggleCategory(c.id)}
              aria-pressed={c.enabled}
              style={{
                minHeight: 36,
                padding: '4px 12px',
                borderRadius: 999,
                fontSize: 12.5,
                fontWeight: 700,
                background: c.enabled ? c.bgLight : 'var(--surface-subtle)',
                color: c.enabled ? '#141416' : 'var(--text-secondary)',
                border: c.enabled ? '1.5px solid #141416' : '1px solid var(--border)',
              }}
            >
              {c.label}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <input
            type="text"
            value={newCat}
            onChange={(e) => setNewCat(e.target.value)}
            placeholder="Add custom category"
            aria-label="Custom category name"
            style={{
              flex: 1,
              minHeight: 40,
              padding: '0 10px',
              borderRadius: 10,
              border: '1px solid var(--border)',
              background: 'var(--surface-subtle)',
            }}
          />
          <button
            type="button"
            className="btn-sm-pill btn-primary"
            onClick={() => {
              if (!newCat.trim()) return;
              onAddCustomCategory(newCat.trim());
              setNewCat('');
            }}
          >
            <Plus size={15} /> Add
          </button>
        </div>
      </section>

      {/* Reset App */}
      <button
        type="button"
        className="btn-pill btn-secondary"
        onClick={onResetApp}
        style={{ width: '100%', color: 'var(--owe-text)' }}
      >
        <RotateCcw size={17} /> Start fresh (reset local cache)
      </button>

      {/* Legal & Account Deletion (Compliance) */}
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <span style={{ fontWeight: 700, fontSize: 14 }}>Privacy &amp; Account</span>
          <div style={{ display: 'flex', gap: 12, fontSize: 13, fontWeight: 600 }}>
            <a href="/privacy.html" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--primary)' }}>
              Privacy Policy
            </a>
            <a href="/terms.html" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--primary)' }}>
              Terms
            </a>
          </div>
        </div>
        {onDeleteAccount && (
          !confirmDeleteOpen ? (
            <button
              type="button"
              className="btn-sm-pill btn-secondary"
              onClick={() => setConfirmDeleteOpen(true)}
              style={{ width: '100%', color: 'var(--owe-text)' }}
            >
              Delete Account
            </button>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div className="t-caption" style={{ color: 'var(--owe-text)' }}>
                This permanently unlinks your profile and deletes your authentication account. Shared flat totals stay intact for roommates.
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="btn-sm-pill btn-secondary"
                  style={{ flex: 1 }}
                  disabled={deletingAccount}
                  onClick={() => setConfirmDeleteOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn-sm-pill"
                  style={{ flex: 1, background: 'var(--owe-bg)', color: 'var(--owe-text)', fontWeight: 700 }}
                  disabled={deletingAccount}
                  onClick={async () => {
                    setDeletingAccount(true);
                    try {
                      await onDeleteAccount();
                    } finally {
                      setDeletingAccount(false);
                      setConfirmDeleteOpen(false);
                    }
                  }}
                >
                  {deletingAccount ? 'Deleting...' : 'Confirm Delete'}
                </button>
              </div>
            </div>
          )
        )}
      </section>

      {/* Change Password Sheet */}
      <BottomSheet
        open={pwSheetOpen}
        onClose={() => setPwSheetOpen(false)}
        title="Change password"
        subtitle={userEmail}
      >
        <form onSubmit={handleChangePassword} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {pwError && (
            <div className="status-badge badge-owe" style={{ whiteSpace: 'normal', padding: 10 }}>
              {pwError}
            </div>
          )}
          <input
            type="password"
            value={newPw}
            onChange={(e) => setNewPw(e.target.value)}
            placeholder="New password (min 6 chars)"
            aria-label="New password"
            style={{
              minHeight: 48,
              padding: '0 14px',
              borderRadius: 12,
              border: '1px solid var(--border)',
              background: 'var(--surface-subtle)',
            }}
          />
          <input
            type="password"
            value={confirmPw}
            onChange={(e) => setConfirmPw(e.target.value)}
            placeholder="Confirm new password"
            aria-label="Confirm new password"
            style={{
              minHeight: 48,
              padding: '0 14px',
              borderRadius: 12,
              border: '1px solid var(--border)',
              background: 'var(--surface-subtle)',
            }}
          />
          <button type="submit" className="btn-pill btn-primary">
            Update Password
          </button>
        </form>
      </BottomSheet>

      {/* Enroll Authenticator App (TOTP 2FA) Sheet */}
      <BottomSheet
        open={mfaSheetOpen}
        onClose={() => {
          setMfaSheetOpen(false);
          setEnrollData(null);
        }}
        title="Setup Authenticator App"
        subtitle="Scan with Google Authenticator, Authy, or 1Password"
      >
        {!isSupabaseConfigured ? (
          <div className="t-body" style={{ color: 'var(--text-secondary)' }}>
            Connect Supabase in `.env` to enable live TOTP Authenticator App verification.
          </div>
        ) : mfaError && !enrollData ? (
          <div className="status-badge badge-owe" style={{ whiteSpace: 'normal', padding: 10 }}>
            {mfaError}
          </div>
        ) : !enrollData ? (
          <div className="skeleton" style={{ height: 220 }} />
        ) : (
          <form onSubmit={handleVerifyEnroll} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div
              style={{
                background: '#FFFFFF',
                padding: 12,
                borderRadius: 18,
                border: '1.5px solid var(--border)',
                margin: '0 auto',
              }}
            >
              <img
                src={enrollData.qrCode}
                alt="Authenticator TOTP QR code"
                width={180}
                height={180}
                style={{ display: 'block' }}
              />
            </div>

            <div
              style={{
                padding: '8px 12px',
                borderRadius: 12,
                background: 'var(--surface-subtle)',
                fontSize: 12,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                Secret: <strong>{enrollData.secret}</strong>
              </span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(enrollData.secret).catch(() => undefined);
                  onNotify('Copied authenticator secret');
                }}
                aria-label="Copy authenticator secret"
              >
                <Copy size={14} />
              </button>
            </div>

            {mfaError && (
              <div className="status-badge badge-owe" style={{ whiteSpace: 'normal', padding: 10 }}>
                {mfaError}
              </div>
            )}

            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={totpCode}
              onChange={(e) => setTotpCode(e.target.value.replace(/[^0-9]/g, ''))}
              placeholder="Enter 6-digit code"
              aria-label="Enter 6-digit authenticator code"
              className="tabular"
              style={{
                minHeight: 52,
                padding: '0 14px',
                borderRadius: 14,
                border: '1.5px solid var(--border)',
                background: 'var(--surface-subtle)',
                fontSize: 22,
                fontWeight: 800,
                textAlign: 'center',
                letterSpacing: '0.25em',
              }}
            />

            <button type="submit" className="btn-pill btn-primary" disabled={mfaBusy}>
              <ShieldCheck size={17} /> {mfaBusy ? 'Verifying...' : 'Verify & Activate'}
            </button>
          </form>
        )}
      </BottomSheet>
    </div>
  );
};
