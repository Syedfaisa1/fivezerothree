import React, { useState } from 'react';
import {
  ArrowLeft,
  Cloud,
  Coins,
  Copy,
  Download,
  Globe,
  KeyRound,
  Moon,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Sun,
  Tag,
} from 'lucide-react';
import { isSupabaseConfigured, signOutUser } from '../lib/supabase';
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

interface SettingsScreenProps {
  state: RoomSplitState;
  offlineQueueCount: number;
  onBack: () => void;
  onOpenInstallGuide: () => void;
  onUpdateRoomName: (name: string) => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onToggleCategory: (catId: CategoryId) => void;
  onAddCustomCategory: (name: string) => void;
  onResetApp: () => void;
  onNotify: (msg: string) => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  state,
  offlineQueueCount,
  onBack,
  onOpenInstallGuide,
  onUpdateRoomName,
  onUpdateSettings,
  onToggleCategory,
  onAddCustomCategory,
  onResetApp,
  onNotify,
}) => {
  const { settings } = state;
  const [newCat, setNewCat] = useState('');
  const [roomInput, setRoomInput] = useState(state.room.name);

  const handleCopyInvite = () => {
    navigator.clipboard?.writeText(state.room.inviteCode).catch(() => undefined);
    onNotify(`Copied room code ${state.room.inviteCode}`);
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
            <div className="t-caption">Flat details, install &amp; preferences</div>
          </div>
        </div>
      </header>

      {/* Install on Mobile */}
      <button
        type="button"
        className="btn-pill btn-primary"
        onClick={onOpenInstallGuide}
        style={{ width: '100%' }}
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

        {isSupabaseConfigured && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <button
              type="button"
              className="btn-sm-pill btn-secondary"
              onClick={() => signOutUser()}
            >
              Sign out of Supabase
            </button>
          </div>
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
    </div>
  );
};
