import React from 'react';
import {
  BarChart3,
  Gamepad2,
  Home,
  LayoutGrid,
  LogOut,
  type LucideIcon,
  Moon,
  Plus,
  ReceiptText,
  Scale,
  Settings,
  Sun,
  Users,
  UtensilsCrossed,
} from 'lucide-react';
import { Member, ScreenId } from '../types';

interface DesktopSidebarProps {
  activeScreen: ScreenId;
  roomName: string;
  activeMember: Member | undefined;
  resolvedTheme: 'light' | 'dark';
  onNavigate: (screen: ScreenId) => void;
  onOpenAdd: () => void;
  onToggleTheme: () => void;
  onOpenProfile: () => void;
  onLogout: () => void;
}

const PRIMARY_NAV: { id: ScreenId; label: string; icon: LucideIcon }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'expenses', label: 'Expenses', icon: ReceiptText },
  { id: 'menu', label: 'Menu', icon: UtensilsCrossed },
  { id: 'more', label: 'More', icon: LayoutGrid },
];

const ROOM_NAV: { id: ScreenId; label: string; icon: LucideIcon }[] = [
  { id: 'games', label: 'Fun Games', icon: Gamepad2 },
  { id: 'members', label: 'Members', icon: Users },
  { id: 'settlement', label: 'Settle Up', icon: Scale },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const DesktopSidebar: React.FC<DesktopSidebarProps> = ({
  activeScreen,
  roomName,
  activeMember,
  resolvedTheme,
  onNavigate,
  onOpenAdd,
  onToggleTheme,
  onOpenProfile,
  onLogout,
}) => {
  const initial = (activeMember?.name || 'R').trim().charAt(0).toUpperCase();

  return (
    <aside className="desktop-sidebar" aria-label="Desktop navigation">
      <div className="desktop-sidebar-top">
        <div className="desktop-brand">
          <img
            src="/icon.svg"
            alt="PadPay"
            width={36}
            height={36}
            style={{ borderRadius: 11, flexShrink: 0 }}
          />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 800, fontSize: 16, lineHeight: 1.15 }}>PadPay</div>
            <div
              className="t-caption"
              style={{
                fontSize: 11.5,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {roomName || 'My Room'}
            </div>
          </div>
        </div>

        <button
          type="button"
          className="btn-pill btn-primary"
          onClick={onOpenAdd}
          style={{ width: '100%', minHeight: 40, fontSize: 13.5 }}
        >
          <Plus size={17} /> Add Expense
        </button>

        <nav className="desktop-nav-group" aria-label="Primary sections">
          <div className="desktop-nav-label">Menu</div>
          {PRIMARY_NAV.map((item) => {
            const Icon = item.icon;
            const active = activeScreen === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`desktop-nav-item ${active ? 'desktop-nav-item-active' : ''}`}
                onClick={() => onNavigate(item.id)}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <nav className="desktop-nav-group" aria-label="Room tools">
          <div className="desktop-nav-label">Room</div>
          {ROOM_NAV.map((item) => {
            const Icon = item.icon;
            const active = activeScreen === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`desktop-nav-item ${active ? 'desktop-nav-item-active' : ''}`}
                onClick={() => onNavigate(item.id)}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="desktop-sidebar-footer">
        <button
          type="button"
          className="desktop-nav-item"
          onClick={onToggleTheme}
          aria-label="Toggle light or dark mode"
        >
          {resolvedTheme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          <span>{resolvedTheme === 'dark' ? 'Light mode' : 'Dark mode'}</span>
        </button>

        {activeMember && (
          <button
            type="button"
            className="desktop-profile-btn"
            onClick={onOpenProfile}
            aria-label={`Open settings for ${activeMember.name}`}
          >
            <span
              className="desktop-profile-avatar"
              style={{ background: activeMember.color || '#FF6B35' }}
            >
              {initial}
            </span>
            <div style={{ minWidth: 0, flex: 1, textAlign: 'left' }}>
              <div
                style={{
                  fontWeight: 700,
                  fontSize: 13.5,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {activeMember.name}
              </div>
              <div className="t-caption" style={{ fontSize: 11.5 }}>
                {activeMember.role === 'admin' ? 'Admin' : 'Roommate'}
              </div>
            </div>
          </button>
        )}

        <button
          type="button"
          className="desktop-logout-btn"
          onClick={onLogout}
          aria-label="Log Out"
        >
          <LogOut size={16} />
          <span>Log Out</span>
        </button>
      </div>
    </aside>
  );
};
