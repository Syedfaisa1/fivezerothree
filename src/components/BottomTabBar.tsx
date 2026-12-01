import React from 'react';
import { Home, LayoutGrid, Plus, ReceiptText, UtensilsCrossed } from 'lucide-react';
import { ScreenId } from '../types';

interface BottomTabBarProps {
  activeScreen: ScreenId;
  onNavigate: (screen: ScreenId) => void;
  onOpenAdd: () => void;
}

const MORE_SUB_SCREENS: ScreenId[] = ['more', 'members', 'settlement', 'reports', 'settings'];

export const BottomTabBar: React.FC<BottomTabBarProps> = ({
  activeScreen,
  onNavigate,
  onOpenAdd,
}) => {
  const isMoreActive = MORE_SUB_SCREENS.includes(activeScreen);

  return (
    <nav className="bottom-nav" aria-label="Main navigation">
      <button
        type="button"
        className="nav-item"
        aria-current={activeScreen === 'home' ? 'page' : undefined}
        aria-label="Home"
        onClick={() => onNavigate('home')}
      >
        <Home size={21} strokeWidth={activeScreen === 'home' ? 2.4 : 1.9} />
        <span>Home</span>
      </button>

      <button
        type="button"
        className="nav-item"
        aria-current={activeScreen === 'expenses' ? 'page' : undefined}
        aria-label="Expenses"
        onClick={() => onNavigate('expenses')}
      >
        <ReceiptText size={21} strokeWidth={activeScreen === 'expenses' ? 2.4 : 1.9} />
        <span>Expenses</span>
      </button>

      <div className="nav-add-wrap">
        <button
          type="button"
          className="nav-add-btn"
          aria-label="Add expense"
          onClick={onOpenAdd}
        >
          <Plus size={26} strokeWidth={2.5} />
        </button>
        <span className="nav-add-label">Add</span>
      </div>

      <button
        type="button"
        className="nav-item"
        aria-current={activeScreen === 'menu' ? 'page' : undefined}
        aria-label="Menu"
        onClick={() => onNavigate('menu')}
      >
        <UtensilsCrossed size={21} strokeWidth={activeScreen === 'menu' ? 2.4 : 1.9} />
        <span>Menu</span>
      </button>

      <button
        type="button"
        className="nav-item"
        aria-current={isMoreActive ? 'page' : undefined}
        aria-label="More screens"
        onClick={() => onNavigate('more')}
      >
        <LayoutGrid size={21} strokeWidth={isMoreActive ? 2.4 : 1.9} />
        <span>More</span>
      </button>
    </nav>
  );
};
