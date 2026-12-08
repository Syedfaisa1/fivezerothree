import React, { useEffect } from 'react';
import {
  ChevronRight,
  Download,
  LogOut,
  Moon,
  Scale,
  Settings,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { Member, ScreenId } from '../types';
import { Avatar } from './Avatar';

interface ProfileSidebarProps {
  open: boolean;
  onClose: () => void;
  member: Member | undefined;
  roomName: string;
  userEmail?: string;
  resolvedTheme: 'light' | 'dark';
  onToggleTheme: () => void;
  onNavigate: (screen: ScreenId) => void;
  onOpenInstallGuide: () => void;
  onLogout: () => void;
}

/**
 * Right-side slide-in profile drawer showing only the active user's profile,
 * theme toggle, quick settings shortcuts, and logout.
 */
export const ProfileSidebar: React.FC<ProfileSidebarProps> = ({
  open,
  onClose,
  member,
  roomName,
  userEmail,
  resolvedTheme,
  onToggleTheme,
  onNavigate,
  onOpenInstallGuide,
  onLogout,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const go = (screen: ScreenId) => {
    onClose();
    onNavigate(screen);
  };

  return (
    <div
      className="sidebar-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Profile menu"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="sidebar-drawer">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* Drawer header */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span className="t-caption" style={{ fontWeight: 800, letterSpacing: '0.06em' }}>
              ACCOUNT
            </span>
            <button
              type="button"
              className="icon-btn-48"
              onClick={onClose}
              aria-label="Close profile sidebar"
              style={{
                width: 36,
                height: 36,
                background: 'var(--surface)',
                border: '1px solid var(--border)',
                color: 'var(--text-secondary)',
              }}
            >
              <X size={18} />
            </button>
          </div>

          {/* Own Profile Card (never shows other roommates) */}
          {member && (
            <div
              className="card"
              style={{
                padding: 14,
                borderRadius: 22,
                display: 'flex',
                alignItems: 'center',
                gap: 12,
              }}
            >
              <Avatar member={member} size={46} />
              <div style={{ minWidth: 0, flex: 1 }}>
                <div
                  style={{
                    fontWeight: 800,
                    fontSize: 16,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {member.name}
                </div>
                {userEmail && (
                  <div
                    className="t-caption"
                    style={{
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {userEmail}
                  </div>
                )}
                <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span
                    style={{
                      fontSize: 10.5,
                      fontWeight: 800,
                      padding: '3px 8px',
                      borderRadius: 999,
                      background: member.role === 'admin' ? '#FFD447' : 'var(--surface-subtle)',
                      color: '#141416',
                    }}
                  >
                    {member.role === 'admin' ? 'Admin' : 'Roommate'}
                  </span>
                  <span className="t-caption" style={{ fontWeight: 600 }}>
                    {roomName}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Theme Toggle */}
          <div
            className="card"
            style={{
              padding: '10px 14px',
              borderRadius: 18,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9, fontWeight: 700, fontSize: 14 }}>
              {resolvedTheme === 'dark' ? <Moon size={17} /> : <Sun size={17} />}
              Theme
            </span>
            <button
              type="button"
              onClick={onToggleTheme}
              className="btn-sm-pill"
              style={{
                minHeight: 34,
                background: resolvedTheme === 'dark' ? '#FFD447' : '#141416',
                color: resolvedTheme === 'dark' ? '#141416' : '#FFFFFF',
              }}
            >
              {resolvedTheme === 'dark' ? 'Dark Mode' : 'Light Mode'}
            </button>
          </div>

          {/* Quick Settings */}
          <div className="card" style={{ padding: 6, borderRadius: 20, display: 'flex', flexDirection: 'column', gap: 2 }}>
            {[
              { label: 'Roommates', icon: Users, onClick: () => go('members') },
              { label: 'Settlement', icon: Scale, onClick: () => go('settlement') },
              { label: 'Settings & Security', icon: Settings, onClick: () => go('settings') },
              {
                label: 'Install on Phone',
                icon: Download,
                onClick: () => {
                  onClose();
                  onOpenInstallGuide();
                },
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={item.onClick}
                  style={{
                    width: '100%',
                    minHeight: 44,
                    padding: '8px 10px',
                    borderRadius: 14,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: 14,
                    fontWeight: 600,
                    color: 'var(--text-primary)',
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                    <Icon size={17} />
                    {item.label}
                  </span>
                  <ChevronRight size={16} style={{ opacity: 0.45 }} />
                </button>
              );
            })}
          </div>
        </div>

        {/* Log Out */}
        <button
          type="button"
          className="btn-pill"
          onClick={() => {
            onClose();
            onLogout();
          }}
          style={{
            width: '100%',
            background: 'var(--owe-bg)',
            color: 'var(--owe-text)',
            fontWeight: 800,
          }}
        >
          <LogOut size={17} /> Log Out
        </button>
      </aside>
    </div>
  );
};
