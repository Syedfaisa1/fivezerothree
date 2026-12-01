import React from 'react';
import {
  Activity,
  ArrowLeftRight,
  BarChart3,
  ChevronRight,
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
    accent: string;
  }[] = [
    {
      id: 'settlement',
      title: 'Settlement',
      subtitle: 'Minimum transfers, UPI pay & close month',
      badge: `${pendingCount} pending`,
      icon: <ArrowLeftRight size={20} />,
      accent: '#15803D',
    },
    {
      id: 'members',
      title: 'Roommates',
      subtitle: 'Add, edit, or view each roommate balance',
      badge: `${state.members.length} members`,
      icon: <Users size={20} />,
      accent: '#4F46E5',
    },
    {
      id: 'reports',
      title: 'Reports',
      subtitle: 'Charts, PDF/CSV export & WhatsApp share',
      badge: formatMoney(metrics.totalSpendPaise, currency),
      icon: <BarChart3 size={20} />,
      accent: '#0369A1',
    },
    {
      id: 'settings',
      title: 'Settings',
      subtitle: 'Install app, invite code, theme & categories',
      badge: state.settings.theme === 'dark' ? 'Dark' : 'Light',
      icon: <Settings size={20} />,
      accent: '#475569',
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <header>
        <h1 className="t-title" style={{ margin: 0 }}>
          More
        </h1>
        <div className="t-caption">{state.room.name} • Balances, reports &amp; settings</div>
      </header>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            className="card"
            onClick={() => onNavigate(item.id)}
            style={{
              width: '100%',
              minHeight: 72,
              padding: '12px 14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              textAlign: 'left',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 12,
                  background: 'var(--primary-soft)',
                  color: item.accent,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                {item.icon}
              </span>
              <div>
                <div style={{ fontWeight: 700, fontSize: 15.5 }}>{item.title}</div>
                <div className="t-caption">{item.subtitle}</div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  padding: '3px 8px',
                  borderRadius: 999,
                  background: 'var(--surface-subtle)',
                }}
              >
                {item.badge}
              </span>
              <ChevronRight size={18} color="var(--text-secondary)" aria-hidden="true" />
            </div>
          </button>
        ))}
      </div>

      {/* Activity Feed */}
      <section className="card" aria-label="Activity feed" style={{ padding: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
          <Activity size={16} color="var(--primary-text)" />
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
                    padding: '6px 10px',
                    borderRadius: 10,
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
