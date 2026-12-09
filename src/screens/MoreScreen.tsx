import React from 'react';
import {
  Activity,
  ArrowLeftRight,
  ArrowUpRight,
  BarChart3,
  Gamepad2,
  Settings,
  Users,
} from 'lucide-react';
import { RoomSplitState, ScreenId } from '../types';
import { MonthMetrics } from '../utils/calculations';
import { formatMoney } from '../utils/format';

interface MoreScreenProps {
  state: RoomSplitState;
  metrics: MonthMetrics;
  onNavigate: (screen: ScreenId) => void;
}

export const MoreScreen: React.FC<MoreScreenProps> = ({
  state,
  metrics,
  onNavigate,
}) => {
  const currency = state.settings.currency;
  const paidIds = state.paidTransfersByMonth[state.month] || [];
  const pendingCount = metrics.transfers.filter((t) => !paidIds.includes(t.id)).length;

  const items: {
    id: ScreenId;
    title: string;
    subtitle: string;
    badge: string;
    icon: React.ReactNode;
    cardBg: string;
  }[] = [
    {
      id: 'games',
      title: 'Fun Games',
      subtitle: 'Tic Tac Toe, Memory, Imposter, Trivia & more',
      badge: '6 games',
      icon: <Gamepad2 size={18} />,
      cardBg: '#93C5FD',
    },
    {
      id: 'settlement',
      title: 'Settlement',
      subtitle: 'Minimum transfers, UPI pay & close month',
      badge: `${pendingCount} pending`,
      icon: <ArrowLeftRight size={18} />,
      cardBg: '#A7F3B5',
    },
    {
      id: 'members',
      title: 'Roommates',
      subtitle: 'Add, edit, or view each roommate balance',
      badge: `${state.members.length} members`,
      icon: <Users size={18} />,
      cardBg: '#C7B9FF',
    },
    {
      id: 'reports',
      title: 'Reports',
      subtitle: 'Charts, PDF/CSV export & WhatsApp share',
      badge: formatMoney(metrics.totalSpendPaise, currency),
      icon: <BarChart3 size={18} />,
      cardBg: '#FFD447',
    },
    {
      id: 'settings',
      title: 'Settings',
      subtitle: 'Account, install app, theme & categories',
      badge: state.settings.theme === 'dark' ? 'Dark' : 'Light',
      icon: <Settings size={18} />,
      cardBg: '#FF7A45',
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <header>
        <h1 className="t-title" style={{ margin: 0 }}>
          More
        </h1>
        <div className="t-caption">{state.room.name} • Balances, reports &amp; settings</div>
      </header>

      {/* Stacked Color-Blocked Cards (inspired by screenshot 5) */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onNavigate(item.id)}
            style={{
              width: '100%',
              minHeight: 82,
              padding: '14px 16px',
              borderRadius: 22,
              background: item.cardBg,
              color: '#141416',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              textAlign: 'left',
              boxShadow: 'var(--shadow-sm)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 999,
                  background: '#141416',
                  color: '#FFFFFF',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                {item.icon}
              </span>
              <div>
                <div style={{ fontWeight: 800, fontSize: 16 }}>{item.title}</div>
                <div style={{ fontSize: 12, fontWeight: 600, opacity: 0.78 }}>{item.subtitle}</div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
              <span
                style={{
                  fontSize: 11.5,
                  fontWeight: 800,
                  padding: '4px 9px',
                  borderRadius: 999,
                  background: 'rgba(255,255,255,0.75)',
                  color: '#141416',
                }}
              >
                {item.badge}
              </span>
              <span className="circle-arrow-btn" style={{ width: 32, height: 32 }}>
                <ArrowUpRight size={16} />
              </span>
            </div>
          </button>
        ))}
      </div>

      {/* Activity Feed */}
      <section className="card" aria-label="Activity feed" style={{ padding: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
          <Activity size={16} />
          <h2 className="t-section" style={{ margin: 0 }}>
            Recent activity
          </h2>
        </div>
        {state.activityLog.length === 0 ? (
          <div className="t-caption">No activity logged yet.</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {state.activityLog.slice(0, 5).map((item) => {
              const actorName =
                state.members.find((m) => m.id === item.actor)?.name || 'Roommate';
              return (
                <div
                  key={item.id}
                  className="t-caption"
                  style={{
                    padding: '7px 10px',
                    borderRadius: 12,
                    background: 'var(--surface-subtle)',
                  }}
                >
                  <strong>{actorName}</strong>: {item.text}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
