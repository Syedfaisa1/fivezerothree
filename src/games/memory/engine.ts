import { GameDifficulty, GameEngine, GamePlayer, GameResult } from '../types';
import { MemoryCardAsset, MemoryTheme, getThemeAssets } from './themes';
import { Member } from '../../types';

export interface MemoryCardItem {
  id: number;
  pairKey: string;
  label: string;
  symbol: string;
  accent?: string;
}

export interface PublicMemoryCard {
  id: number;
  hidden: boolean;
  pairKey?: string;
  label?: string;
  symbol?: string;
  accent?: string;
  matched?: boolean;
}

export interface MemoryState {
  deck: MemoryCardItem[];
  revealed: number[];
  matched: number[];
  turn: string;
  playerOrder: string[];
  scores: Record<string, number>;
  streaks: Record<string, number>;
  bestStreaks: Record<string, number>;
  flipsThisTurn: number[];
  pendingMismatch: boolean;
  moves: number;
  pairs: 4 | 6 | 8 | 12;
  theme: MemoryTheme;
  flipHistory: number[];
}

export interface PublicMemoryView {
  cards: PublicMemoryCard[];
  turn: string;
  playerOrder: string[];
  scores: Record<string, number>;
  streaks: Record<string, number>;
  bestStreaks: Record<string, number>;
  flipsThisTurn: number[];
  pendingMismatch: boolean;
  moves: number;
  pairs: 4 | 6 | 8 | 12;
  theme: MemoryTheme;
}

export type MemoryAction =
  | { type: 'flip'; index: number }
  | { type: 'resolveMismatch' };

function cryptoRandomInt(maxExclusive: number): number {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return buf[0] % maxExclusive;
  }
  return Math.floor(Math.random() * maxExclusive);
}

export function shuffleDeck<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = cryptoRandomInt(i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildDeck(assets: MemoryCardAsset[], pairs: 4 | 6 | 8 | 12): MemoryCardItem[] {
  const chosen = assets.slice(0, pairs);
  const doubled: Omit<MemoryCardItem, 'id'>[] = [];
  for (const item of chosen) {
    doubled.push({ ...item });
    doubled.push({ ...item });
  }
  const shuffled = shuffleDeck(doubled);
  return shuffled.map((card, idx) => ({ ...card, id: idx }));
}

function nextPlayerId(order: string[], current: string): string {
  if (order.length <= 1) return current;
  const idx = order.indexOf(current);
  return order[(idx + 1) % order.length];
}

export const MemoryEngine: GameEngine<MemoryState, MemoryAction> = {
  id: 'memory',
  minPlayers: 1,
  maxPlayers: 6,

  init(players: GamePlayer[], settings?: Record<string, unknown>): MemoryState {
    const rawPairs = settings?.pairs;
    const pairs: 4 | 6 | 8 | 12 =
      rawPairs === 4 || rawPairs === 6 || rawPairs === 8 || rawPairs === 12
        ? rawPairs
        : 6;
    const theme: MemoryTheme =
      typeof settings?.theme === 'string'
        ? (settings.theme as MemoryTheme)
        : 'emoji';
    const members = Array.isArray(settings?.members)
      ? (settings.members as Member[])
      : [];

    const assets = getThemeAssets(theme, members);
    const deck = buildDeck(assets, pairs);

    const playerOrder = players.length > 0 ? players.map((p) => p.id) : ['solo'];
    const scores: Record<string, number> = {};
    const streaks: Record<string, number> = {};
    const bestStreaks: Record<string, number> = {};
    for (const id of playerOrder) {
      scores[id] = 0;
      streaks[id] = 0;
      bestStreaks[id] = 0;
    }

    return {
      deck,
      revealed: [],
      matched: [],
      turn: playerOrder[0],
      playerOrder,
      scores,
      streaks,
      bestStreaks,
      flipsThisTurn: [],
      pendingMismatch: false,
      moves: 0,
      pairs,
      theme,
      flipHistory: [],
    };
  },

  validate(state: MemoryState, playerId: string, action: MemoryAction): boolean {
    if (action.type === 'resolveMismatch') {
      return state.pendingMismatch && state.flipsThisTurn.length === 2;
    }
    if (action.type !== 'flip') return false;
    if (state.pendingMismatch) return false;
    if (state.turn !== playerId) return false;
    if (!Number.isInteger(action.index) || action.index < 0 || action.index >= state.deck.length) {
      return false;
    }
    if (state.matched.includes(action.index)) return false;
    if (state.flipsThisTurn.includes(action.index)) return false;
    return state.flipsThisTurn.length < 2;
  },

  apply(state: MemoryState, playerId: string, action: MemoryAction): MemoryState {
    if (!MemoryEngine.validate(state, playerId, action)) {
      return state;
    }

    if (action.type === 'resolveMismatch') {
      return {
        ...state,
        flipsThisTurn: [],
        revealed: [...state.matched],
        pendingMismatch: false,
        turn: nextPlayerId(state.playerOrder, state.turn),
      };
    }

    const nextFlips = [...state.flipsThisTurn, action.index];
    const nextRevealed = Array.from(new Set([...state.matched, ...nextFlips]));
    const nextHistory = [...state.flipHistory, action.index];

    if (nextFlips.length < 2) {
      return {
        ...state,
        flipsThisTurn: nextFlips,
        revealed: nextRevealed,
        flipHistory: nextHistory,
      };
    }

    const [idxA, idxB] = nextFlips;
    const isMatch = state.deck[idxA].pairKey === state.deck[idxB].pairKey;

    if (isMatch) {
      const nextMatched = Array.from(new Set([...state.matched, idxA, idxB]));
      const nextScore = (state.scores[playerId] || 0) + 1;
      const nextStreak = (state.streaks[playerId] || 0) + 1;
      const nextBest = Math.max(state.bestStreaks[playerId] || 0, nextStreak);
      return {
        ...state,
        matched: nextMatched,
        revealed: nextMatched,
        flipsThisTurn: [],
        pendingMismatch: false,
        moves: state.moves + 1,
        scores: { ...state.scores, [playerId]: nextScore },
        streaks: { ...state.streaks, [playerId]: nextStreak },
        bestStreaks: { ...state.bestStreaks, [playerId]: nextBest },
        flipHistory: nextHistory,
      };
    }

    // Mismatch: leave both revealed until resolveMismatch fires
    return {
      ...state,
      flipsThisTurn: nextFlips,
      revealed: nextRevealed,
      pendingMismatch: true,
      moves: state.moves + 1,
      streaks: { ...state.streaks, [playerId]: 0 },
      flipHistory: nextHistory,
    };
  },

  viewFor(state: MemoryState): PublicMemoryView {
    const matchedSet = new Set(state.matched);
    const revealedSet = new Set(state.revealed);
    const cards: PublicMemoryCard[] = state.deck.map((card) => {
      const isVisible = matchedSet.has(card.id) || revealedSet.has(card.id);
      if (!isVisible) {
        return { id: card.id, hidden: true };
      }
      return {
        id: card.id,
        hidden: false,
        pairKey: card.pairKey,
        label: card.label,
        symbol: card.symbol,
        accent: card.accent,
        matched: matchedSet.has(card.id),
      };
    });

    return {
      cards,
      turn: state.turn,
      playerOrder: state.playerOrder,
      scores: state.scores,
      streaks: state.streaks,
      bestStreaks: state.bestStreaks,
      flipsThisTurn: state.flipsThisTurn,
      pendingMismatch: state.pendingMismatch,
      moves: state.moves,
      pairs: state.pairs,
      theme: state.theme,
    };
  },

  isOver(state: MemoryState): GameResult {
    if (state.matched.length < state.deck.length) {
      return { over: false, scores: state.scores };
    }
    const maxScore = Math.max(0, ...Object.values(state.scores));
    const winners = Object.entries(state.scores)
      .filter(([, score]) => score === maxScore)
      .map(([id]) => id);
    return { over: true, winners, scores: state.scores };
  },

  botAction(
    state: MemoryState,
    botId: string,
    level: GameDifficulty
  ): MemoryAction | null {
    if (state.pendingMismatch || state.turn !== botId) return null;
    if (state.matched.length >= state.deck.length) return null;

    const memoryLimit = level === 'easy' ? 2 : level === 'medium' ? 6 : state.deck.length;
    const matchedSet = new Set(state.matched);
    const flipsSet = new Set(state.flipsThisTurn);

    // Recent unmatched card indices the bot remembers (bounded by memoryLimit)
    const seenUnmatched: number[] = [];
    for (let i = state.flipHistory.length - 1; i >= 0; i--) {
      const idx = state.flipHistory[i];
      if (!matchedSet.has(idx) && !seenUnmatched.includes(idx)) {
        seenUnmatched.push(idx);
        if (seenUnmatched.length >= memoryLimit) break;
      }
    }

    const available = state.deck
      .map((c) => c.id)
      .filter((id) => !matchedSet.has(id) && !flipsSet.has(id));
    if (available.length === 0) return null;

    // 2nd flip: try to match the 1st flipped card using remembered cards
    if (state.flipsThisTurn.length === 1) {
      const firstIdx = state.flipsThisTurn[0];
      const firstKey = state.deck[firstIdx].pairKey;
      const matchInMemory = seenUnmatched.find(
        (idx) => idx !== firstIdx && state.deck[idx].pairKey === firstKey
      );
      if (matchInMemory !== undefined) {
        return { type: 'flip', index: matchInMemory };
      }
      const unseenPool = available.filter((id) => !seenUnmatched.includes(id));
      const pool = unseenPool.length > 0 ? unseenPool : available;
      return { type: 'flip', index: pool[Math.floor(Math.random() * pool.length)] };
    }

    // 1st flip: if a known pair exists in remembered cards, flip one of them
    const byKey = new Map<string, number[]>();
    for (const idx of seenUnmatched) {
      const key = state.deck[idx].pairKey;
      const arr = byKey.get(key) || [];
      arr.push(idx);
      byKey.set(key, arr);
      if (arr.length >= 2) {
        return { type: 'flip', index: arr[0] };
      }
    }

    const unseenPool = available.filter((id) => !seenUnmatched.includes(id));
    const pool = unseenPool.length > 0 ? unseenPool : available;
    return { type: 'flip', index: pool[Math.floor(Math.random() * pool.length)] };
  },
};
