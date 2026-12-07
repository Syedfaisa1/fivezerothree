import React, { useState } from 'react';
import { Coffee, Edit3, Minus, Moon, Plus, Sun, UserPlus, UtensilsCrossed } from 'lucide-react';
import { DAY_KEYS } from '../data/defaults';
import { DayKey, MealSlotKey, MemberId, RoomSplitState } from '../types';
import { MonthMetrics } from '../utils/calculations';
import { formatMoney, formatMonthLabel, getTodayWeekdayKey } from '../utils/format';
import { Avatar } from '../components/Avatar';
import { BottomSheet } from '../components/BottomSheet';

interface MenuScreenProps {
  state: RoomSplitState;
  metrics: MonthMetrics;
  onUpdateDish: (day: DayKey, slot: MealSlotKey, dish: string) => void;
  onAdjustMealCount: (memberId: MemberId, delta: number) => void;
  onAddGuestMeal: (hostMemberId: MemberId, count: number, note: string) => void;
}

const SLOT_META: { key: MealSlotKey; label: string; icon: React.ReactNode }[] = [
  { key: 'breakfast', label: 'Breakfast', icon: <Coffee size={15} /> },
  { key: 'lunch', label: 'Lunch', icon: <Sun size={15} /> },
  { key: 'dinner', label: 'Dinner', icon: <Moon size={15} /> },
];

const QUICK_DISHES = [
  'Poha & Chai',
  'Idli Sambar',
  'Dal Tadka & Rice',
  'Rajma Chawal',
  'Paneer Bhurji & Roti',
  'Veg Biryani & Raita',
];

export const MenuScreen: React.FC<MenuScreenProps> = ({
  state,
  metrics,
  onUpdateDish,
  onAdjustMealCount,
  onAddGuestMeal,
}) => {
  const [selectedDay, setSelectedDay] = useState<DayKey>(getTodayWeekdayKey());
  const [editingSlot, setEditingSlot] = useState<{ day: DayKey; slot: MealSlotKey } | null>(null);
  const [dishInput, setDishInput] = useState('');
  const [guestSheetOpen, setGuestSheetOpen] = useState(false);
  const [guestHost, setGuestHost] = useState<MemberId>(
    state.activeMemberId || state.members[0]?.id || ''
  );
  const [guestCount, setGuestCount] = useState(1);
  const [guestNote, setGuestNote] = useState('');
  const currency = state.settings.currency;
  const guestMeals = state.guestMealsByMonth[state.month] || [];

  const openEditor = (day: DayKey, slot: MealSlotKey) => {
    setDishInput(state.weeklyMenu[day][slot]);
    setEditingSlot({ day, slot });
  };

  const saveDish = () => {
    if (!editingSlot) return;
    onUpdateDish(editingSlot.day, editingSlot.slot, dishInput.trim());
    setEditingSlot(null);
  };

  const hostMember = state.members.find((m) => m.id === guestHost) || state.members[0];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <header className="sub-header">
        <div>
          <h1 className="t-title" style={{ margin: 0 }}>
            Menu &amp; Meals
          </h1>
          <div className="t-caption">{formatMonthLabel(state.month)} • Weekly dishes</div>
        </div>
        <button
          type="button"
          className="btn-sm-pill btn-secondary"
          onClick={() => setGuestSheetOpen(true)}
        >
          <UserPlus size={15} /> Guest meal
        </button>
      </header>

      {/* Running Meal Rate Card */}
      <section className="bento-yellow" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <div style={{ fontSize: 12, fontWeight: 800, opacity: 0.8 }}>
            RUNNING MEAL RATE
          </div>
          <div className="t-amount-lg tabular" style={{ color: '#141416', marginTop: 2 }}>
            {formatMoney(metrics.mealRatePaise, currency)}
            <span style={{ fontSize: 13, fontWeight: 600 }}> / meal</span>
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div className="tabular" style={{ fontWeight: 800, fontSize: 16, color: '#141416' }}>
            {metrics.totalMeals} meals
          </div>
          <div style={{ fontSize: 12, fontWeight: 600, opacity: 0.8 }}>
            {formatMoney(metrics.mealsSpendPaise, currency)} Meals spend
          </div>
        </div>
      </section>

      {/* Week View Selector */}
      <section aria-label="Weekly menu">
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(7, 1fr)',
            gap: 4,
            marginBottom: 10,
          }}
        >
          {DAY_KEYS.map((d) => {
            const active = selectedDay === d.key;
            return (
              <button
                key={d.key}
                type="button"
                onClick={() => setSelectedDay(d.key)}
                aria-pressed={active}
                style={{
                  minHeight: 42,
                  padding: '6px 2px',
                  borderRadius: 999,
                  fontWeight: 600,
                  fontSize: 12.5,
                  background: active ? 'var(--primary)' : 'var(--surface)',
                  color: active ? '#FFFFFF' : 'var(--text-primary)',
                  border: active ? '1px solid var(--primary)' : '1px solid var(--border)',
                }}
              >
                {d.short}
              </button>
            );
          })}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {SLOT_META.map((slot) => {
            const dish = state.weeklyMenu[selectedDay][slot.key];
            return (
              <button
                key={slot.key}
                type="button"
                className="card"
                onClick={() => openEditor(selectedDay, slot.key)}
                aria-label={`Edit ${slot.label}: ${dish || 'Not set'}`}
                style={{
                  width: '100%',
                  minHeight: 60,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  textAlign: 'left',
                  padding: '12px 14px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 10,
                      background: 'var(--primary-soft)',
                      color: 'var(--primary-text)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {slot.icon}
                  </span>
                  <div>
                    <div className="t-caption" style={{ fontWeight: 600 }}>
                      {slot.label}
                    </div>
                    <div
                      style={{
                        fontWeight: 600,
                        fontSize: 15,
                        color: dish ? 'var(--text-primary)' : 'var(--text-secondary)',
                      }}
                    >
                      {dish || 'Tap to add dish'}
                    </div>
                  </div>
                </div>
                <Edit3 size={16} color="var(--text-secondary)" aria-hidden="true" />
              </button>
            );
          })}
        </div>
      </section>

      {/* Meal-Count Stepper per Member */}
      <section className="card" aria-label="Meal count stepper per member" style={{ padding: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <UtensilsCrossed size={16} color="var(--primary-text)" />
            <h2 className="t-section" style={{ margin: 0 }}>
              Meal counts
            </h2>
          </div>
          {guestMeals.length > 0 && <span className="t-caption">Incl. guest meals</span>}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {state.members.map((m) => {
            const count = metrics.memberSummaries[m.id]?.meals || 0;
            const costPaise = count * metrics.mealRatePaise;
            const guestSum = guestMeals
              .filter((g) => g.hostMemberId === m.id)
              .reduce((s, g) => s + g.count, 0);

            return (
              <div
                key={m.id}
                style={{
                  padding: '8px 10px',
                  borderRadius: 12,
                  background: 'var(--surface-subtle)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Avatar member={m} size={30} />
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>
                      {m.name}
                      {guestSum > 0 && (
                        <span className="t-caption"> (+{guestSum} guest)</span>
                      )}
                    </div>
                    <div className="t-caption tabular">{formatMoney(costPaise, currency)}</div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <button
                    type="button"
                    className="icon-btn-48"
                    aria-label={`Decrease meals for ${m.name}`}
                    onClick={() => onAdjustMealCount(m.id, -1)}
                    style={{
                      background: 'var(--surface)',
                      border: '1px solid var(--border)',
                    }}
                  >
                    <Minus size={16} />
                  </button>
                  <span
                    className="tabular"
                    style={{ minWidth: 28, textAlign: 'center', fontWeight: 700, fontSize: 16 }}
                  >
                    {count}
                  </span>
                  <button
                    type="button"
                    className="icon-btn-48"
                    aria-label={`Increase meals for ${m.name}`}
                    onClick={() => onAdjustMealCount(m.id, 1)}
                    style={{
                      background: 'var(--primary)',
                      color: '#FFFFFF',
                    }}
                  >
                    <Plus size={16} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Edit Dish Bottom Sheet */}
      <BottomSheet
        open={Boolean(editingSlot)}
        onClose={() => setEditingSlot(null)}
        title={
          editingSlot
            ? `Edit ${DAY_KEYS.find((d) => d.key === editingSlot.day)?.full} ${editingSlot.slot}`
            : 'Edit dish'
        }
      >
        <input
          type="text"
          value={dishInput}
          onChange={(e) => setDishInput(e.target.value)}
          placeholder="Enter dish name"
          aria-label="Dish name"
          style={{
            minHeight: 48,
            padding: '0 14px',
            borderRadius: 12,
            border: '1px solid var(--border)',
            background: 'var(--surface-subtle)',
            fontSize: 15,
          }}
        />
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {QUICK_DISHES.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDishInput(d)}
              style={{
                minHeight: 36,
                padding: '4px 10px',
                borderRadius: 999,
                background: 'var(--surface-subtle)',
                border: '1px solid var(--border)',
                fontSize: 12.5,
                fontWeight: 500,
              }}
            >
              {d}
            </button>
          ))}
        </div>
        <button type="button" className="btn-pill btn-primary" onClick={saveDish}>
          Save Dish
        </button>
      </BottomSheet>

      {/* Guest Meal Bottom Sheet */}
      <BottomSheet
        open={guestSheetOpen}
        onClose={() => setGuestSheetOpen(false)}
        title="Add guest meal"
        subtitle="Guest meals count toward the host roommate"
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${Math.min(5, Math.max(2, state.members.length))}, 1fr)`,
            gap: 5,
          }}
        >
          {state.members.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setGuestHost(m.id)}
              style={{
                minHeight: 44,
                borderRadius: 10,
                border: guestHost === m.id ? `2px solid ${m.color}` : '1px solid var(--border)',
                background: guestHost === m.id ? 'var(--primary-soft)' : 'var(--surface)',
                fontSize: 11.5,
                fontWeight: 600,
              }}
            >
              {m.name}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span className="t-body" style={{ fontWeight: 600 }}>
            Number of guest meals
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              type="button"
              className="icon-btn-48"
              style={{ border: '1px solid var(--border)' }}
              onClick={() => setGuestCount((c) => Math.max(1, c - 1))}
              aria-label="Decrease guest meals"
            >
              <Minus size={16} />
            </button>
            <span className="tabular" style={{ fontWeight: 700, fontSize: 18 }}>
              {guestCount}
            </span>
            <button
              type="button"
              className="icon-btn-48"
              style={{ background: 'var(--primary)', color: '#FFFFFF' }}
              onClick={() => setGuestCount((c) => c + 1)}
              aria-label="Increase guest meals"
            >
              <Plus size={16} />
            </button>
          </div>
        </div>
        <input
          type="text"
          value={guestNote}
          onChange={(e) => setGuestNote(e.target.value)}
          placeholder="Note (optional)"
          aria-label="Guest meal note"
          style={{
            minHeight: 44,
            padding: '0 12px',
            borderRadius: 12,
            border: '1px solid var(--border)',
            background: 'var(--surface-subtle)',
          }}
        />
        {hostMember && (
          <button
            type="button"
            className="btn-pill btn-primary"
            onClick={() => {
              onAddGuestMeal(hostMember.id, guestCount, guestNote);
              setGuestNote('');
              setGuestSheetOpen(false);
            }}
          >
            Add {guestCount} meal(s) to {hostMember.name}
          </button>
        )}
      </BottomSheet>
    </div>
  );
};
