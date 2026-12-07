import React, { useState } from 'react';
import {
  ArrowLeft,
  Cloud,
  Coins,
  Copy,
  Download,
  Globe,
  KeyRound,
  Lock,
  LogOut,
  Moon,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Sun,
  Tag,
  User,
} from 'lucide-react';
import { localResetPassword } from '../lib/localAuth';
import { isSupabaseConfigured, updateUserPassword } from '../lib/supabase';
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
  onUpdateRoomName: (name: string) => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onToggleCategory: (catId: CategoryId) => void;
  onAddCustomCategory: (name: string) => void;
  onLogout: () => void;
  onResetApp: () => void;
  onNotify: (msg: string) => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  state,
  userEmail,
  userName,
  offlineQueueCount,
  onBack,
  onOpenInstallGuide,
  onUpdateRoomName,
  onUpdateSettings,
  onToggleCategory,
  onAddCustomCategory,
  onLogout,
  onResetApp,
  onNotify,
}) => {
  const { settings } = state;
  const [newCat, setNewCat] = useState('');
  const [roomInput, setRoomInput] = useState(state.room.name);
  const [pwSheetOpen, setPwSheetOpen] = useState(false);
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwError, setPwError] = useState('');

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
            <div className="t-caption">Account, flat details &amp; preferences</div>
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
                color: 'var(--primary-text)',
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
            <Lock size={15} /> Change password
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
      </section>

      {/* Install on Mobile */}
      <button
        type="button"
        className="btn-pill"
        onClick={onOpenInstallGuide}
        style={{ width: '100%', background: '#FFD447', color: '#141416' }}
      >
        <Download size={18} /> Install RoomSplit on Phone
      </button>

      {/* Room & Supabase Sync Card */}
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 700 }}>
            <KeyRound size={17} color="var(--primary-text)" />
            Room invite code
          </span>
          <button
            type="button"
            onClick={handleCopyInvite}
            style={{
              minHeight: 34,
              padding: '4px 10px',
              borderRadius: 999,
              background: 'var(--primary-soft)',
              color: 'var(--primary-text)',
              fontWeight: 700,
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
            <Cloud size={15} color="var(--primary-text)" />
            {isSupabaseConfigured ? 'Supabase Realtime connected' : 'Local offline storage active'}
          </span>
          <span className="t-caption">{offlineQueueCount} queued</span>
        </div>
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
                  fontWeight: 600,
                  textTransform: 'capitalize',
                  background: settings.theme === t ? 'var(--primary)' : 'var(--surface-subtle)',
                  color: settings.theme === t ? '#FFFFFF' : 'var(--text-primary)',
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
          <Tag size={16} color="var(--primary-text)" />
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
                fontWeight: 600,
                background: c.enabled ? c.bgLight : 'var(--surface-subtle)',
                color: c.enabled ? c.color : 'var(--text-secondary)',
                border: c.enabled ? `1px solid ${c.color}` : '1px solid var(--border)',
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
        <RotateCcw size={17} /> Start fresh (reset room &amp; data)
      </button>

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
    </div>
  );
};
