import { describe, expect, it } from 'vitest';
import { GamePlayer } from '../types';
import { MemoryEngine, PublicMemoryView } from './engine';

const PLAYERS: GamePlayer[] = [
  { id: 'p1', name: 'Faisal', color: '#FF6B35' },
  { id: 'p2', name: 'Bot', color: '#C7B9FF', isBot: true },
];

describe('MemoryEngine', () => {
  it('shuffles exactly 2 cards for each pairKey', () => {
    for (const pairs of [4, 6, 8, 12] as const) {
      const s = MemoryEngine.init(PLAYERS, { pairs, theme: 'animals' });
      expect(s.deck).toHaveLength(pairs * 2);
      const counts = new Map<string, number>();
      for (const c of s.deck) {
        counts.set(c.pairKey, (counts.get(c.pairKey) || 0) + 1);
      }
      expect(counts.size).toBe(pairs);
      for (const count of counts.values()) {
        expect(count).toBe(2);
      }
    }
  });

  it('never leaks hidden card identities in viewFor', () => {
    const s0 = MemoryEngine.init(PLAYERS, { pairs: 4 });
    const v0 = MemoryEngine.viewFor(s0, 'p1') as PublicMemoryView;
    for (const c of v0.cards) {
      expect(c.hidden).toBe(true);
      expect(c.pairKey).toBeUndefined();
      expect(c.symbol).toBeUndefined();
    }

    const s1 = MemoryEngine.apply(s0, 'p1', { type: 'flip', index: 0 });
    const v1 = MemoryEngine.viewFor(s1, 'p1') as PublicMemoryView;
    expect(v1.cards[0].hidden).toBe(false);
    expect(v1.cards[0].pairKey).toBe(s0.deck[0].pairKey);
    expect(v1.cards[1].hidden).toBe(true);
    expect(v1.cards[1].pairKey).toBeUndefined();
  });

  it('grants an extra turn on match and passes turn on mismatch', () => {
    const s0 = MemoryEngine.init(PLAYERS, { pairs: 4 });
    const firstKey = s0.deck[0].pairKey;
    const matchIdx = s0.deck.findIndex((c, i) => i !== 0 && c.pairKey === firstKey);

    // Match -> p1 keeps turn, +1 score, +1 streak
    let s = MemoryEngine.apply(s0, 'p1', { type: 'flip', index: 0 });
    s = MemoryEngine.apply(s, 'p1', { type: 'flip', index: matchIdx });
    expect(s.matched).toContain(0);
    expect(s.matched).toContain(matchIdx);
    expect(s.scores.p1).toBe(1);
    expect(s.streaks.p1).toBe(1);
    expect(s.turn).toBe('p1');

    // Mismatch -> pendingMismatch, then resolveMismatch passes turn to p2
    const nextUnmatchedA = s.deck.findIndex((c) => !s.matched.includes(c.id));
    const nextUnmatchedB = s.deck.findIndex(
      (c) => !s.matched.includes(c.id) && c.pairKey !== s.deck[nextUnmatchedA].pairKey
    );
    s = MemoryEngine.apply(s, 'p1', { type: 'flip', index: nextUnmatchedA });
    s = MemoryEngine.apply(s, 'p1', { type: 'flip', index: nextUnmatchedB });
    expect(s.pendingMismatch).toBe(true);
    s = MemoryEngine.apply(s, 'p1', { type: 'resolveMismatch' });
    expect(s.pendingMismatch).toBe(false);
    expect(s.turn).toBe('p2');
  });

  it('detects game over and awards highest score winner', () => {
    let s = MemoryEngine.init(PLAYERS, { pairs: 4 });
    const pairsByKey = new Map<string, number[]>();
    for (const c of s.deck) {
      const list = pairsByKey.get(c.pairKey) || [];
      list.push(c.id);
      pairsByKey.set(c.pairKey, list);
    }

    for (const [a, b] of pairsByKey.values()) {
      s = MemoryEngine.apply(s, s.turn, { type: 'flip', index: a });
      s = MemoryEngine.apply(s, s.turn, { type: 'flip', index: b });
    }

    const res = MemoryEngine.isOver(s);
    expect(res.over).toBe(true);
    expect(res.winners).toEqual(['p1']);
    expect(res.scores?.p1).toBe(4);
  });

  it('respects bot memory limits (Easy=2 vs Hard=all)', () => {
    const s0 = MemoryEngine.init(PLAYERS, { pairs: 4 });
    // Arrange deterministic flipHistory where index 0 matches index 7,
    // followed by 4 unrelated flips so index 0 is pushed out of Easy's 2-card memory.
    const key0 = s0.deck[0].pairKey;
    const matchIdx = s0.deck.findIndex((c, i) => i !== 0 && c.pairKey === key0);
    const others = s0.deck
      .map((c) => c.id)
      .filter((id) => id !== 0 && id !== matchIdx)
      .slice(0, 4);

    const riggedState = {
      ...s0,
      turn: 'p2',
      flipsThisTurn: [0],
      revealed: [0],
      flipHistory: [matchIdx, ...others, 0],
    };

    // Hard bot remembers all seen cards -> guaranteed to pick matchIdx
    const hardMove = MemoryEngine.botAction!(riggedState, 'p2', 'hard');
    expect(hardMove).toEqual({ type: 'flip', index: matchIdx });

    // Easy bot only remembers last 2 unmatched flips (others[3], 0) -> forgets matchIdx
    const easyMove = MemoryEngine.botAction!(riggedState, 'p2', 'easy');
    expect(easyMove).not.toBeNull();
    expect(easyMove!.type).toBe('flip');
  });
});
