import { GameDifficulty, GameEngine, GamePlayer, GameResult } from '../types';

export type TicTacToeMark = 'X' | 'O';
export type TicTacToeCell = TicTacToeMark | null;

export interface TicTacToeState {
  board: TicTacToeCell[];
  turn: string;
  marks: Record<string, TicTacToeMark>;
  playerOrder: [string, string];
  round: number;
  bestOf: 1 | 3 | 5;
  seriesScore: Record<string, number>;
  roundWinner: string | 'draw' | null;
  winningLine: number[] | null;
  history: { cell: number; mark: TicTacToeMark; playerId: string }[];
}

export type TicTacToeAction =
  | { type: 'place'; cell: number }
  | { type: 'nextRound' };

export const WIN_LINES: readonly [number, number, number][] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

export function getWinningLine(
  board: readonly TicTacToeCell[]
): { mark: TicTacToeMark; line: [number, number, number] } | null {
  for (const line of WIN_LINES) {
    const [a, b, c] = line;
    const m = board[a];
    if (m && m === board[b] && m === board[c]) {
      return { mark: m, line: [a, b, c] };
    }
  }
  return null;
}

function getLegalCells(board: readonly TicTacToeCell[]): number[] {
  const cells: number[] = [];
  for (let i = 0; i < 9; i++) {
    if (board[i] === null) cells.push(i);
  }
  return cells;
}

function getSeriesTarget(bestOf: 1 | 3 | 5): number {
  return Math.ceil(bestOf / 2);
}

function isSeriesFinished(state: TicTacToeState): boolean {
  const target = getSeriesTarget(state.bestOf);
  return Object.values(state.seriesScore).some((s) => s >= target);
}

function findImmediateWinningCell(
  board: readonly TicTacToeCell[],
  mark: TicTacToeMark
): number | null {
  for (const cell of getLegalCells(board)) {
    const next = [...board];
    next[cell] = mark;
    if (getWinningLine(next)?.mark === mark) {
      return cell;
    }
  }
  return null;
}

function minimax(
  board: TicTacToeCell[],
  depth: number,
  isMax: boolean,
  botMark: TicTacToeMark,
  oppMark: TicTacToeMark,
  alpha: number,
  beta: number
): number {
  const win = getWinningLine(board);
  if (win) {
    return win.mark === botMark ? 10 - depth : depth - 10;
  }
  const legal = getLegalCells(board);
  if (legal.length === 0) return 0;

  if (isMax) {
    let best = -Infinity;
    for (const cell of legal) {
      board[cell] = botMark;
      const score = minimax(board, depth + 1, false, botMark, oppMark, alpha, beta);
      board[cell] = null;
      best = Math.max(best, score);
      alpha = Math.max(alpha, best);
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const cell of legal) {
      board[cell] = oppMark;
      const score = minimax(board, depth + 1, true, botMark, oppMark, alpha, beta);
      board[cell] = null;
      best = Math.min(best, score);
      beta = Math.min(beta, best);
      if (beta <= alpha) break;
    }
    return best;
  }
}

export const TicTacToeEngine: GameEngine<TicTacToeState, TicTacToeAction> = {
  id: 'tictactoe',
  minPlayers: 2,
  maxPlayers: 2,

  init(players: GamePlayer[], settings?: Record<string, unknown>): TicTacToeState {
    const p1 = players[0]?.id || 'p1';
    const p2 = players[1]?.id || 'p2';
    const rawBestOf = settings?.bestOf;
    const bestOf: 1 | 3 | 5 =
      rawBestOf === 3 || rawBestOf === 5 ? rawBestOf : 1;

    return {
      board: Array<TicTacToeCell>(9).fill(null),
      turn: p1,
      marks: { [p1]: 'X', [p2]: 'O' },
      playerOrder: [p1, p2],
      round: 1,
      bestOf,
      seriesScore: { [p1]: 0, [p2]: 0 },
      roundWinner: null,
      winningLine: null,
      history: [],
    };
  },

  validate(state: TicTacToeState, playerId: string, action: TicTacToeAction): boolean {
    if (action.type === 'nextRound') {
      return state.roundWinner !== null && !isSeriesFinished(state);
    }
    if (action.type !== 'place') return false;
    if (state.roundWinner !== null) return false;
    if (state.turn !== playerId) return false;
    if (!Number.isInteger(action.cell) || action.cell < 0 || action.cell > 8) return false;
    return state.board[action.cell] === null;
  },

  apply(state: TicTacToeState, playerId: string, action: TicTacToeAction): TicTacToeState {
    if (!TicTacToeEngine.validate(state, playerId, action)) {
      return state;
    }

    if (action.type === 'nextRound') {
      const [p1, p2] = state.playerOrder;
      const xPlayer = state.marks[p1] === 'X' ? p1 : p2;
      const starter =
        state.roundWinner === 'draw'
          ? xPlayer
          : state.roundWinner === p1
          ? p2
          : p1;

      return {
        ...state,
        board: Array<TicTacToeCell>(9).fill(null),
        turn: starter,
        round: state.round + 1,
        roundWinner: null,
        winningLine: null,
        history: [],
      };
    }

    const mark = state.marks[playerId];
    const nextBoard = [...state.board];
    nextBoard[action.cell] = mark;
    const nextHistory = [...state.history, { cell: action.cell, mark, playerId }];

    const win = getWinningLine(nextBoard);
    if (win) {
      return {
        ...state,
        board: nextBoard,
        history: nextHistory,
        roundWinner: playerId,
        winningLine: win.line,
        seriesScore: {
          ...state.seriesScore,
          [playerId]: (state.seriesScore[playerId] || 0) + 1,
        },
      };
    }

    if (getLegalCells(nextBoard).length === 0) {
      return {
        ...state,
        board: nextBoard,
        history: nextHistory,
        roundWinner: 'draw',
        winningLine: null,
      };
    }

    const [p1, p2] = state.playerOrder;
    const nextTurn = playerId === p1 ? p2 : p1;
    return {
      ...state,
      board: nextBoard,
      turn: nextTurn,
      history: nextHistory,
    };
  },

  viewFor(state: TicTacToeState): TicTacToeState {
    // No hidden secrets in Tic Tac Toe
    return state;
  },

  isOver(state: TicTacToeState): GameResult {
    const target = getSeriesTarget(state.bestOf);
    const [p1, p2] = state.playerOrder;
    if ((state.seriesScore[p1] || 0) >= target) {
      return { over: true, winners: [p1], scores: state.seriesScore };
    }
    if ((state.seriesScore[p2] || 0) >= target) {
      return { over: true, winners: [p2], scores: state.seriesScore };
    }
    if (state.bestOf === 1 && state.roundWinner === 'draw') {
      return { over: true, winners: [], scores: state.seriesScore };
    }
    return { over: false, scores: state.seriesScore };
  },

  botAction(
    state: TicTacToeState,
    botId: string,
    level: GameDifficulty
  ): TicTacToeAction | null {
    if (state.roundWinner !== null || state.turn !== botId) return null;
    const legal = getLegalCells(state.board);
    if (legal.length === 0) return null;

    if (level === 'easy') {
      const pick = legal[Math.floor(Math.random() * legal.length)];
      return { type: 'place', cell: pick };
    }

    const botMark = state.marks[botId];
    const oppMark: TicTacToeMark = botMark === 'X' ? 'O' : 'X';

    if (level === 'medium') {
      const winCell = findImmediateWinningCell(state.board, botMark);
      if (winCell !== null) return { type: 'place', cell: winCell };
      const blockCell = findImmediateWinningCell(state.board, oppMark);
      if (blockCell !== null) return { type: 'place', cell: blockCell };
      if (state.board[4] === null) return { type: 'place', cell: 4 };
      const pick = legal[Math.floor(Math.random() * legal.length)];
      return { type: 'place', cell: pick };
    }

    // Hard: full minimax with alpha-beta pruning
    if (legal.length === 9) {
      return { type: 'place', cell: 4 };
    }
    let bestScore = -Infinity;
    let bestCell = legal[0];
    const scratch = [...state.board];
    for (const cell of legal) {
      scratch[cell] = botMark;
      const score = minimax(scratch, 0, false, botMark, oppMark, -Infinity, Infinity);
      scratch[cell] = null;
      if (score > bestScore) {
        bestScore = score;
        bestCell = cell;
      }
    }
    return { type: 'place', cell: bestCell };
  },
};
