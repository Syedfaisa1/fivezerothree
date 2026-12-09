import React, { useEffect, useState } from 'react';
import { ChevronLeft, MessageCircle, RotateCcw, Timer, Trophy } from 'lucide-react';
import { PublicMemoryView } from '../../games/memory/engine';
import { GamePlayer } from '../../games/types';

interface MemoryMatchBoardProps {
  view: PublicMemoryView;
  players: GamePlayer[];
  isSolo: boolean;
  isOnline: boolean;
  amHost: boolean;
  botThinking: boolean;
  roomCode?: string;
  onFlip: (index: number) => void;
  onRematch: () => void;
  onBackToHub: () => void;
  onToggleChat?: () => void;
}

function formatSeconds(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const MemoryMatchBoard: React.FC<MemoryMatchBoardProps> = ({
  view,
  players,
  isSolo,
  isOnline,
  amHost,
  botThinking,
  roomCode,
  onFlip,
  onRematch,
  onBackToHub,
  onToggleChat,
}) => {
  const [elapsedSec, setElapsedSec] = useState(0);
  const [bestTimeSec, setBestTimeSec] = useState<number | null>(() => {
    try {
      const saved = localStorage.getItem(`padpay-memory-best-${view.pairs}`);
      return saved ? Number(saved) : null;
    } catch {
      return null;
    }
  });

  const matchedCount = view.cards.filter((c) => c.matched).length;
  const isOver = matchedCount === view.cards.length && view.cards.length > 0;
  const currentTurnPlayer = players.find((p) => p.id === view.turn);

  // Solo timer
  useEffect(() => {
    setElapsedSec(0);
  }, [view.pairs, view.moves === 0]);

  useEffect(() => {
    if (isOver) return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [isOver]);

  // Save solo personal best
  useEffect(() => {
    if (!isSolo || !isOver) return;
    setBestTimeSec((prev) => {
      const next = prev === null ? elapsedSec : Math.min(prev, elapsedSec);
      try {
        localStorage.setItem(`padpay-memory-best-${view.pairs}`, String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, [isSolo, isOver, elapsedSec, view.pairs]);

  const cols = view.pairs === 12 ? 4 : view.pairs === 8 ? 4 : 4;
  const topBestStreak = Math.max(0, ...Object.values(view.bestStreaks));
  const maxScore = Math.max(0, ...Object.values(view.scores));
  const winners = players.filter((p) => (view.scores[p.id] || 0) === maxScore);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <header className="sub-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            type="button"
            className="icon-btn-48"
            onClick={onBackToHub}
            aria-label="Back to Games Hub"
          >
            <ChevronLeft size={22} />
          </button>
          <div>
            <h1 className="t-title" style={{ margin: 0 }}>
              Memory Match
            </h1>
            <div className="t-caption">
              {view.pairs} pairs • {view.moves} moves
              {isOnline && roomCode ? ` • ${roomCode}` : ''}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span className="status-badge" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
            <Timer size={13} /> {formatSeconds(elapsedSec)}
          </span>
          {isOnline && onToggleChat && (
            <button
              type="button"
              className="btn-sm-pill btn-secondary"
              onClick={onToggleChat}
            >
              <MessageCircle size={15} />
            </button>
          )}
        </div>
      </header>

      {/* Player Score Chips */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 6,
          justifyContent: 'center',
        }}
      >
        {players.map((p) => {
          const active = !isOver && view.turn === p.id;
          const score = view.scores[p.id] || 0;
          return (
            <div
              key={p.id}
              style={{
                padding: '6px 12px',
                borderRadius: 999,
                background: active ? '#FF6B35' : 'var(--surface)',
                color: active ? '#FFFFFF' : 'var(--text-primary)',
                border: active ? '1.5px solid #FF6B35' : '1.5px solid var(--border)',
                fontSize: 12.5,
                fontWeight: 800,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <span>
                {p.name}
                {p.isBot ? ' (Bot)' : ''}
              </span>
              <span
                style={{
                  padding: '1px 7px',
                  borderRadius: 999,
                  background: active ? 'rgba(255,255,255,0.22)' : 'var(--surface-subtle)',
                  fontSize: 11.5,
                }}
              >
                {score}
              </span>
            </div>
          );
        })}
      </div>

      {/* Turn / Thinking line */}
      {!isOver && (
        <div style={{ textAlign: 'center', minHeight: 20 }}>
          <span className="t-caption" style={{ fontWeight: 700 }}>
            {view.pendingMismatch
              ? 'No match — flipping back...'
              : botThinking
              ? `${currentTurnPlayer?.name || 'Bot'} is thinking...`
              : isSolo
              ? `Matched ${matchedCount / 2} of ${view.pairs} pairs`
              : `${currentTurnPlayer?.name || 'Player'}'s turn`}
          </span>
        </div>
      )}

      {/* Card Grid */}
      <div
        className="card"
        style={{
          padding: view.pairs === 12 ? 10 : 12,
          borderRadius: 24,
          maxWidth: 400,
          width: '100%',
          margin: '0 auto',
        }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
            gap: view.pairs === 12 ? 6 : 8,
          }}
        >
          {view.cards.map((card, idx) => {
            const isFaceUp = !card.hidden;
            const isMatched = Boolean(card.matched);
            const isMismatch =
              view.pendingMismatch && view.flipsThisTurn.includes(idx);

            return (
              <button
                key={card.id}
                type="button"
                onClick={() => onFlip(idx)}
                disabled={isFaceUp || view.pendingMismatch || botThinking}
                aria-label={
                  isFaceUp
                    ? `Card ${idx + 1}, ${card.label || 'revealed'}`
                    : `Card ${idx + 1}, face down`
                }
                style={{
                  aspectRatio: view.pairs === 12 ? '1 / 1.05' : '1 / 1',
                  borderRadius: 14,
                  background: isMatched
                    ? '#A7F3B5'
                    : isMismatch
                    ? '#FECACA'
                    : isFaceUp
                    ? '#FFFFFF'
                    : 'linear-gradient(145deg, #FF7A45 0%, #FF6B35 100%)',
                  color: isFaceUp ? card.accent || '#141416' : '#FFFFFF',
                  border: isMatched
                    ? '2px solid #16A34A'
                    : isMismatch
                    ? '2px solid #EF4444'
                    : isFaceUp
                    ? '1.5px solid var(--border)'
                    : 'none',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 2,
                  padding: 4,
                  boxShadow: isFaceUp ? 'var(--shadow-sm)' : '0 4px 10px rgba(255,107,53,0.22)',
                  transform: isFaceUp ? 'scale(1)' : 'scale(0.98)',
                  transition: 'transform 160ms ease, background 180ms ease',
                }}
              >
                {isFaceUp ? (
                  <>
                    <span
                      style={{
                        fontSize: view.pairs === 12 ? 22 : 26,
                        lineHeight: 1,
                        fontWeight: 800,
                      }}
                    >
                      {card.symbol}
                    </span>
                    {view.theme === 'group' && card.label && (
                      <span
                        style={{
                          fontSize: 9.5,
                          fontWeight: 800,
                          color: '#141416',
                          maxWidth: '100%',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {card.label}
                      </span>
                    )}
                  </>
                ) : (
                  <span style={{ fontSize: 16, fontWeight: 900, opacity: 0.85 }}>?</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Results Card */}
      {isOver && (
        <section
          className="card"
          style={{
            padding: 16,
            borderRadius: 22,
            background: '#FFD447',
            color: '#141416',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 10,
            textAlign: 'center',
          }}
        >
          <Trophy size={26} />
          <div style={{ fontWeight: 800, fontSize: 17 }}>
            {isSolo
              ? 'All Pairs Matched!'
              : winners.length > 1
              ? `Tie: ${winners.map((w) => w.name).join(' & ')}!`
              : `${winners[0]?.name || 'Winner'} wins!`}
          </div>
          <div style={{ fontSize: 12.5, fontWeight: 700, opacity: 0.82 }}>
            {view.moves} moves • {formatSeconds(elapsedSec)} • Best streak {topBestStreak}
            {isSolo && bestTimeSec !== null ? ` • Best ${formatSeconds(bestTimeSec)}` : ''}
          </div>

          <div style={{ display: 'flex', gap: 8, width: '100%', maxWidth: 320 }}>
            {(!isOnline || amHost) && (
              <button
                type="button"
                className="btn-pill btn-primary"
                onClick={onRematch}
                style={{ flex: 1 }}
              >
                <RotateCcw size={16} /> Play Again
              </button>
            )}
            <button
              type="button"
              className="btn-pill btn-secondary"
              onClick={onBackToHub}
              style={{ flex: 1 }}
            >
              Games Hub
            </button>
          </div>
        </section>
      )}
    </div>
  );
};
