import React from 'react';
import { RoomSplitState, ScreenId } from '../types';
import { computeEffectiveMeals, computeMonthMetrics } from '../utils/calculations';
import { formatMonthLabel } from '../utils/format';
import { getTodayIso } from '../data/defaults';
import { AddExpenseSheet } from './AddExpenseSheet';
import { BottomTabBar } from './BottomTabBar';
import { ExpensesScreen } from '../screens/ExpensesScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { MembersScreen } from '../screens/MembersScreen';
import { MenuScreen } from '../screens/MenuScreen';
import { ReportsScreen } from '../screens/ReportsScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { SettlementScreen } from '../screens/SettlementScreen';

const noop = () => undefined;

interface PhoneFrameProps {
  label: string;
  theme: 'light' | 'dark';
  screen: ScreenId;
  state: RoomSplitState;
  addSheetOpen?: boolean;
}

const ShowcasePhone: React.FC<PhoneFrameProps> = ({
  label,
  theme,
  screen,
  state,
  addSheetOpen = false,
}) => {
  const themedState: RoomSplitState = {
    ...state,
    settings: { ...state.settings, theme },
  };
  const mealCounts = themedState.mealCountsByMonth[themedState.month] || {};
  const guestMeals = themedState.guestMealsByMonth[themedState.month] || [];
  const metrics = computeMonthMetrics(
    themedState.expenses,
    themedState.members,
    themedState.month,
    mealCounts,
    guestMeals
  );
  const effectiveMeals = computeEffectiveMeals(themedState.members, mealCounts, guestMeals);

  const renderScreen = () => {
    switch (screen) {
      case 'home':
        return (
          <HomeScreen
            state={themedState}
            metrics={metrics}
            canInstallPwa
            onOpenInstallGuide={noop}
            onShiftMonth={noop}
            onNavigate={noop}
            onOpenAdd={noop}
            onEditExpense={noop}
            onSelectActiveMember={noop}
            instantNumbers
          />
        );
      case 'menu':
        return (
          <MenuScreen
            state={themedState}
            metrics={metrics}
            onUpdateDish={noop}
            onAdjustMealCount={noop}
            onAddGuestMeal={noop}
          />
        );
      case 'expenses':
        return (
          <ExpensesScreen
            state={themedState}
            onEditExpense={noop}
            onDeleteExpense={noop}
            onOpenAdd={noop}
          />
        );
      case 'members':
        return (
          <MembersScreen
            state={themedState}
            metrics={metrics}
            onBack={noop}
            onSelectActiveMember={noop}
            onAddMember={noop}
            onUpdateMember={noop}
            onRemoveMember={noop}
            onRegenerateQr={async () => undefined}
            onNotify={noop}
          />
        );
      case 'settlement':
        return (
          <SettlementScreen
            state={themedState}
            metrics={metrics}
            onBack={noop}
            onToggleTransferPaid={noop}
            onCloseMonth={noop}
          />
        );
      case 'reports':
        return (
          <ReportsScreen
            state={themedState}
            metrics={metrics}
            onBack={noop}
            onNotify={noop}
          />
        );
      case 'settings':
        return (
          <SettingsScreen
            state={themedState}
            userEmail="roommate@example.com"
            userName={themedState.members[0]?.name || 'Roommate'}
            offlineQueueCount={0}
            onBack={noop}
            onOpenInstallGuide={noop}
            onUpdateRoomName={noop}
            onUpdateSettings={noop}
            onToggleCategory={noop}
            onAddCustomCategory={noop}
            onLogout={noop}
            onResetApp={noop}
            onNotify={noop}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="showcase-item">
      <span className="showcase-label">{label}</span>
      <div className="phone-shell phone-shell-showcase" data-theme={theme}>
        <div className="safe-top-bar">
          <span>{themedState.room.name || 'RoomSplit'}</span>
          <span>{formatMonthLabel(themedState.month)}</span>
        </div>
        <main className="screen-scroll">{renderScreen()}</main>
        <BottomTabBar activeScreen={screen} onNavigate={noop} onOpenAdd={noop} />
        {addSheetOpen && (
          <AddExpenseSheet
            open
            onClose={noop}
            editingExpense={null}
            members={themedState.members}
            categories={themedState.categories}
            activeMemberId={themedState.activeMemberId}
            defaultDate={getTodayIso()}
            defaultSplit={themedState.settings.defaultSplit}
            currency={themedState.settings.currency}
            effectiveMeals={effectiveMeals}
            monthClosed={themedState.closedMonths.includes(themedState.month)}
            monthLabel={formatMonthLabel(themedState.month)}
            onSave={noop}
          />
        )}
      </div>
    </div>
  );
};

export const ShowcaseGallery: React.FC<{ state: RoomSplitState }> = ({ state }) => {
  return (
    <div className="showcase-grid">
      <section>
        <h2 className="showcase-section-title">
          Light Mode — All Screens (Live Room Data)
        </h2>
        <div className="showcase-row">
          <ShowcasePhone label="1. Home" theme="light" screen="home" state={state} />
          <ShowcasePhone label="2. Add Expense" theme="light" screen="home" state={state} addSheetOpen />
          <ShowcasePhone label="3. Expenses" theme="light" screen="expenses" state={state} />
          <ShowcasePhone label="4. Menu & Meals" theme="light" screen="menu" state={state} />
          <ShowcasePhone label="5. Roommates" theme="light" screen="members" state={state} />
          <ShowcasePhone label="6. Settlement" theme="light" screen="settlement" state={state} />
          <ShowcasePhone label="7. Reports" theme="light" screen="reports" state={state} />
          <ShowcasePhone label="8. Settings" theme="light" screen="settings" state={state} />
        </div>
      </section>

      <section>
        <h2 className="showcase-section-title">
          Dark Mode (#0F1514) — Home &amp; Settlement
        </h2>
        <div className="showcase-row">
          <ShowcasePhone label="Home (Dark Mode)" theme="dark" screen="home" state={state} />
          <ShowcasePhone label="Settlement (Dark Mode)" theme="dark" screen="settlement" state={state} />
        </div>
      </section>
    </div>
  );
};
