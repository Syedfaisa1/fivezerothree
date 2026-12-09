import React, { useEffect } from 'react';
import {
  Home,
  LayoutGrid,
  Plus,
  ReceiptText,
  Scale,
  UserPlus,
  UtensilsCrossed,
} from 'lucide-react';
import { ScreenId } from '../types';

interface BottomTabBarProps {
  activeScreen: ScreenId;
  quickMenuOpen?: boolean;
  onToggleQuickMenu?: () => void;
  onCloseQuickMenu?: () => void;
  onNavigate: (screen: ScreenId) => void;
  onOpenAdd: () => void;
}

const MORE_SUB_SCREENS: ScreenId[] = ['more', 'games', 'members', 'settlement', 'reports', 'settings'];

export const BottomTabBar: React.FC<BottomTabBarProps> = ({
  activeScreen,
  quickMenuOpen = false,
  onToggleQuickMenu,
  onCloseQuickMenu,
  onNavigate,
  onOpenAdd,
}) => {
  const isMoreActive = MORE_SUB_SCREENS.includes(activeScreen);

  useEffect(() => {
    if (!quickMenuOpen || !onCloseQuickMenu) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseQuickMenu();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [quickMenuOpen, onCloseQuickMenu]);

  const actions = [
    {
      label: 'Settle Up',
      bg: '#A7F3B5',
      icon: Scale,
      delay: '90ms',
      onClick: () => {
        onCloseQuickMenu?.();
        onNavigate('settlement');
      },
    },
    {
      label: 'Add Roommate',
      bg: '#C7B9FF',
      icon: UserPlus,
      delay: '60ms',
      onClick: () => {
        onCloseQuickMenu?.();
        onNavigate('members');
      },
    },
    {
      label: 'Log Meal',
      bg: '#FFD447',
      icon: UtensilsCrossed,
      delay: '30ms',
      onClick: () => {
        onCloseQuickMenu?.();
        onNavigate('menu');
      },
    },
    {
      label: 'Add Expense',
      bg: '#FF6B35',
      icon: ReceiptText,
      delay: '0ms',
      onClick: () => {
        onCloseQuickMenu?.();
        onOpenAdd();
      },
    },
  ];

  return (
    <>
      {quickMenuOpen && (
        <>
          <div
            className="quick-menu-backdrop"
            onClick={onCloseQuickMenu}
            aria-hidden="true"
          />
          <div className="quick-menu-stack" role="menu" aria-label="Quick actions">
            {actions.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  type="button"
                  role="menuitem"
                  className="quick-menu-pill"
                  style={{ animationDelay: item.delay }}
                  onClick={item.onClick}
                >
                  <span className="quick-menu-icon" style={{ background: item.bg }}>
                    <Icon size={17} strokeWidth={2.3} />
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </>
      )}

      <div className="bottom-dock">
        <nav className="bottom-nav" aria-label="Main navigation">
          <button
            type="button"
            className="nav-item"
            aria-current={activeScreen === 'home' ? 'page' : undefined}
            aria-label="Home"
            onClick={() => {
              onCloseQuickMenu?.();
              onNavigate('home');
            }}
          >
            <Home size={19} strokeWidth={activeScreen === 'home' ? 2.4 : 2} />
            <span>Home</span>
          </button>

          <button
            type="button"
            className="nav-item"
            aria-current={activeScreen === 'expenses' ? 'page' : undefined}
            aria-label="Expenses"
            onClick={() => {
              onCloseQuickMenu?.();
              onNavigate('expenses');
            }}
          >
            <ReceiptText size={19} strokeWidth={activeScreen === 'expenses' ? 2.4 : 2} />
            <span>Bills</span>
          </button>

          <button
            type="button"
            className="nav-item"
            aria-current={activeScreen === 'menu' ? 'page' : undefined}
            aria-label="Menu"
            onClick={() => {
              onCloseQuickMenu?.();
              onNavigate('menu');
            }}
          >
            <UtensilsCrossed size={19} strokeWidth={activeScreen === 'menu' ? 2.4 : 2} />
            <span>Menu</span>
          </button>

          <button
            type="button"
            className="nav-item"
            aria-current={isMoreActive ? 'page' : undefined}
            aria-label="More screens"
            onClick={() => {
              onCloseQuickMenu?.();
              onNavigate('more');
            }}
          >
            <LayoutGrid size={19} strokeWidth={isMoreActive ? 2.4 : 2} />
            <span>More</span>
          </button>
        </nav>

        <button
          type="button"
          className={`nav-add-btn ${quickMenuOpen ? 'is-open' : ''}`}
          aria-label={quickMenuOpen ? 'Close quick actions' : 'Quick actions'}
          aria-expanded={quickMenuOpen}
          onClick={() => (onToggleQuickMenu ? onToggleQuickMenu() : onOpenAdd())}
        >
          <Plus size={26} strokeWidth={2.6} />
        </button>
      </div>
    </>
  );
};
