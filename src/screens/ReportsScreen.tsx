import React, { useState } from 'react';
import {
  ArcElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js';
import { Doughnut, Line } from 'react-chartjs-2';
import { jsPDF } from 'jspdf';
import { ArrowLeft, Download, FileText, Share2, TrendingUp } from 'lucide-react';
import { RoomSplitState } from '../types';
import { computeMonthMetrics, MonthMetrics } from '../utils/calculations';
import {
  formatMoney,
  formatMonthLabel,
  getDaysInMonthKey,
  shiftMonthKey,
} from '../utils/format';

ChartJS.register(
  ArcElement,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
  Filler
);

interface ReportsScreenProps {
  state: RoomSplitState;
  metrics: MonthMetrics;
  onBack: () => void;
  onNotify: (msg: string) => void;
}

export const ReportsScreen: React.FC<ReportsScreenProps> = ({
  state,
  metrics,
  onBack,
  onNotify,
}) => {
  const [sharedFeedback, setSharedFeedback] = useState(false);
  const currency = state.settings.currency;
  const monthLabel = formatMonthLabel(state.month);
  const prevMonthKey = shiftMonthKey(state.month, -1);
  const prevMetrics = computeMonthMetrics(
    state.expenses,
    state.members,
    prevMonthKey,
    state.mealCountsByMonth[prevMonthKey] || {},
    state.guestMealsByMonth[prevMonthKey] || []
  );

  const activeExpenses = state.expenses.filter(
    (e) => !e.deletedAt && e.date.startsWith(state.month)
  );

  const activeCategories = state.categories
    .filter((c) => (metrics.categoryTotalsPaise[c.id] || 0) > 0)
    .sort(
      (a, b) =>
        (metrics.categoryTotalsPaise[b.id] || 0) - (metrics.categoryTotalsPaise[a.id] || 0)
    );

  const totalPaise = Math.max(1, metrics.totalSpendPaise);

  const doughnutData = {
    labels: activeCategories.map((c) => c.label),
    datasets: [
      {
        data: activeCategories.map((c) =>
          Math.round((metrics.categoryTotalsPaise[c.id] || 0) / 100)
        ),
        backgroundColor: activeCategories.map((c) => c.color),
        borderWidth: 0,
      },
    ],
  };

  const daysCount = getDaysInMonthKey(state.month);
  const dailySpend = Array.from({ length: daysCount }, (_, idx) => {
    const dayKey = `${state.month}-${String(idx + 1).padStart(2, '0')}`;
    const paise = activeExpenses
      .filter((e) => e.date === dayKey)
      .reduce((s, e) => s + e.amountPaise, 0);
    return Math.round(paise / 100);
  });

  const lineData = {
    labels: dailySpend.map((_, i) => String(i + 1)),
    datasets: [
      {
        label: 'Daily spend',
        data: dailySpend,
        borderColor: '#0F766E',
        backgroundColor: 'rgba(15, 118, 110, 0.14)',
        fill: true,
        tension: 0.3,
        pointRadius: 2.5,
      },
    ],
  };

  const handleExportCSV = () => {
    const rows = [
      ['Date', 'Category', 'Paid By', 'Split Type', 'Amount (INR)', 'Note'],
      ...activeExpenses.map((e) => [
        e.date,
        e.title,
        state.members.find((m) => m.id === e.paidBy)?.name || '',
        e.splitType,
        String(Math.round(e.amountPaise / 100)),
        e.note || '',
      ]),
    ];
    const csv = rows
      .map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `RoomSplit-${state.month}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify(`Exported RoomSplit-${state.month}.csv`);
  };

  const handleExportPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text(`${state.room.name} — ${monthLabel} Summary`, 14, 18);
    doc.setFontSize(12);
    doc.text(
      `Total Spend: ${formatMoney(metrics.totalSpendPaise, currency)} | Per head: ${formatMoney(
        metrics.perHeadPaise,
        currency
      )}`,
      14,
      28
    );

    let y = 40;
    doc.setFontSize(13);
    doc.text('Expenses:', 14, y);
    y += 7;
    doc.setFontSize(10);
    for (const exp of activeExpenses) {
      const payerName = state.members.find((m) => m.id === exp.paidBy)?.name || '';
      doc.text(
        `${exp.date}  ${exp.title}  (${payerName})  ${formatMoney(exp.amountPaise, currency)}`,
        14,
        y
      );
      y += 6;
    }

    y += 6;
    doc.setFontSize(13);
    doc.text('Minimum Transfers:', 14, y);
    y += 7;
    doc.setFontSize(10);
    for (const tr of metrics.transfers) {
      const fromName = state.members.find((m) => m.id === tr.from)?.name || '';
      const toName = state.members.find((m) => m.id === tr.to)?.name || '';
      doc.text(
        `${fromName} pays ${toName}: ${formatMoney(tr.amountPaise, currency)}`,
        14,
        y
      );
      y += 6;
    }

    doc.save(`RoomSplit-${state.month}.pdf`);
    onNotify(`Downloaded RoomSplit-${state.month}.pdf`);
  };

  const handleShareWhatsApp = () => {
    const lines = [
      `*RoomSplit • ${state.room.name} (${monthLabel})*`,
      `Total: ${formatMoney(metrics.totalSpendPaise, currency)} (${formatMoney(
        metrics.perHeadPaise,
        currency
      )}/head)`,
      '',
      '*Settlements:*',
      ...(metrics.transfers.length > 0
        ? metrics.transfers.map((t) => {
            const fromName = state.members.find((m) => m.id === t.from)?.name || '';
            const toName = state.members.find((m) => m.id === t.to)?.name || '';
            return `• ${fromName} pays ${toName}: ${formatMoney(t.amountPaise, currency)}`;
          })
        : ['• Everyone is settled!']),
    ].join('\n');
    navigator.clipboard?.writeText(lines).catch(() => undefined);
    setSharedFeedback(true);
    window.setTimeout(() => setSharedFeedback(false), 2000);
    window.open(
      `https://wa.me/?text=${encodeURIComponent(lines)}`,
      '_blank',
      'noopener,noreferrer'
    );
    onNotify('Summary copied & WhatsApp opened');
  };

  const prevPaise = prevMetrics.totalSpendPaise;
  const deltaPct =
    prevPaise > 0
      ? Math.round(((metrics.totalSpendPaise - prevPaise) / prevPaise) * 100)
      : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <header className="sub-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button type="button" className="icon-btn-48" onClick={onBack} aria-label="Back to More">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="t-title" style={{ margin: 0 }}>
              Reports
            </h1>
            <div className="t-caption">{monthLabel} spend insights</div>
          </div>
        </div>
      </header>

      {/* Category Chart */}
      <section className="card" aria-label="Category breakdown chart">
        <h2 className="t-section" style={{ margin: '0 0 12px' }}>
          Category breakdown
        </h2>
        {activeCategories.length === 0 ? (
          <div className="t-caption">Add expenses in {monthLabel} to view category charts.</div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ width: 128, height: 128, flexShrink: 0 }}>
              <Doughnut
                data={doughnutData}
                options={{
                  cutout: '64%',
                  plugins: { legend: { display: false } },
                  animation: false,
                }}
              />
            </div>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
              {activeCategories.map((cat) => {
                const val = metrics.categoryTotalsPaise[cat.id] || 0;
                const pct = Math.round((val / totalPaise) * 100);
                return (
                  <div
                    key={cat.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      fontSize: 12.5,
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <span
                        style={{
                          width: 8,
                          height: 8,
                          borderRadius: 99,
                          background: cat.color,
                        }}
                      />
                      {cat.label}
                    </span>
                    <span className="tabular" style={{ fontWeight: 600 }}>
                      {pct}%
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Daily Spend Line Chart */}
      <section className="card" aria-label="Daily spend line chart">
        <h2 className="t-section" style={{ margin: '0 0 8px' }}>
          Daily spend (Days 1–{daysCount})
        </h2>
        <div style={{ height: 120 }}>
          <Line
            data={lineData}
            options={{
              maintainAspectRatio: false,
              plugins: { legend: { display: false } },
              animation: false,
              scales: {
                x: { grid: { display: false }, ticks: { maxTicksLimit: 6 } },
                y: { ticks: { maxTicksLimit: 4 } },
              },
            }}
          />
        </div>
      </section>

      {/* Month Comparison (dynamic against actual previous month) */}
      <section className="card" aria-label="Month comparison">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <h2 className="t-section" style={{ margin: 0 }}>
            Month comparison
          </h2>
          {deltaPct !== null && (
            <span className="status-badge badge-pending">
              <TrendingUp size={12} /> {deltaPct >= 0 ? `+${deltaPct}%` : `${deltaPct}%`}
            </span>
          )}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <div style={{ padding: 10, borderRadius: 12, background: 'var(--surface-subtle)' }}>
            <div className="t-caption">{formatMonthLabel(prevMonthKey)}</div>
            <div className="tabular" style={{ fontWeight: 700, fontSize: 18 }}>
              {formatMoney(prevPaise, currency)}
            </div>
          </div>
          <div style={{ padding: 10, borderRadius: 12, background: 'var(--primary-soft)' }}>
            <div className="t-caption">{monthLabel}</div>
            <div
              className="tabular"
              style={{ fontWeight: 700, fontSize: 18, color: 'var(--primary-text)' }}
            >
              {formatMoney(metrics.totalSpendPaise, currency)}
            </div>
          </div>
        </div>
      </section>

      {/* Export & Share */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', gap: 10 }}>
          <button
            type="button"
            className="btn-pill btn-secondary"
            style={{ flex: 1 }}
            onClick={handleExportCSV}
          >
            <Download size={17} /> Export CSV
          </button>
          <button
            type="button"
            className="btn-pill btn-secondary"
            style={{ flex: 1 }}
            onClick={handleExportPDF}
          >
            <FileText size={17} /> Export PDF
          </button>
        </div>
        <button
          type="button"
          className="btn-pill btn-primary"
          style={{ width: '100%' }}
          onClick={handleShareWhatsApp}
        >
          <Share2 size={18} /> {sharedFeedback ? 'Copied Summary!' : 'Share summary to WhatsApp'}
        </button>
      </div>
    </div>
  );
};
