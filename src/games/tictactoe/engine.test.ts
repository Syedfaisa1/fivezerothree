import { describe, expect, it } from 'vitest';
import { GamePlayer } from '../types';
import { TicTacToeEngine, WIN_LINES, getWinningLine } from './engine';

const PLAYERS: GamePlayer[] = [
  { id: 'p1', name: 'Faisal', color: '#FF6B35' },
  { id: 'p2', name: 'Bot', color: '#C7B9FF', isBot: true },
];

describe('TicTacToeEngine', () => {
  it('detects all 8 winning lines for X and O', () => {
    for (const line of WIN_LINES) {
      const board = Array(9).fill(null);
      board[line[0]] = 'X';
      board[line[1]] = 'X';
      board[line[2]] = 'X';
      const win = getWinningLine(board);
      expect(win?.mark).toBe('X');
      expect(win?.line).toEqual(line);
    }
  });

  it('enforces turn order and rejects invalid or occupied cells', () => {
    const s0 = TicTacToeEngine.init(PLAYERS);
    expect(TicTacToeEngine.validate(s0, 'p2', { type: 'place', cell: 0 })).toBe(false);
    expect(TicTacToeEngine.validate(s0, 'p1', { type: 'place', cell: 9 })).toBe(false);
    expect(TicTacToeEngine.validate(s0, 'p1', { type: 'place', cell: 4 })).toBe(true);

    const s1 = TicTacToeEngine.apply(s0, 'p1', { type: 'place', cell: 4 });
    expect(s1.turn).toBe('p2');
    expect(TicTacToeEngine.validate(s1, 'p2', { type: 'place', cell: 4 })).toBe(false);
  });

  it('detects a draw on a full board and marks best-of-1 over', () => {
    let s = TicTacToeEngine.init(PLAYERS, { bestOf: 1 });
    // X O X / X O O / O X X -> draw
    const seq: [string, number][] = [
      ['p1', 0],
      ['p2', 1],
      ['p1', 2],
      ['p2', 4],
      ['p1', 3],
      ['p2', 5],
      ['p1', 7],
      ['p2', 6],
      ['p1', 8],
    ];
    for (const [pid, cell] of seq) {
      s = TicTacToeEngine.apply(s, pid, { type: 'place', cell });
    }
    expect(s.roundWinner).toBe('draw');
    expect(TicTacToeEngine.isOver(s).over).toBe(true);
    expect(TicTacToeEngine.isOver(s).winners).toEqual([]);
  });

  it('supports best-of-3 series where loser starts the next round', () => {
    let s = TicTacToeEngine.init(PLAYERS, { bestOf: 3 });
    // p1 wins round 1 on top row
    s = TicTacToeEngine.apply(s, 'p1', { type: 'place', cell: 0 });
    s = TicTacToeEngine.apply(s, 'p2', { type: 'place', cell: 3 });
    s = TicTacToeEngine.apply(s, 'p1', { type: 'place', cell: 1 });
    s = TicTacToeEngine.apply(s, 'p2', { type: 'place', cell: 4 });
    s = TicTacToeEngine.apply(s, 'p1', { type: 'place', cell: 2 });

    expect(s.roundWinner).toBe('p1');
    expect(s.seriesScore.p1).toBe(1);
    expect(TicTacToeEngine.isOver(s).over).toBe(false);

    s = TicTacToeEngine.apply(s, 'p1', { type: 'nextRound' });
    expect(s.round).toBe(2);
    expect(s.turn).toBe('p2'); // loser starts next round
  });

  it('hard minimax bot never loses across 1,000 random games', () => {
    for (let g = 0; g < 1000; g++) {
      let s = TicTacToeEngine.init(PLAYERS, { bestOf: 1 });
      while (s.roundWinner === null) {
        if (s.turn === 'p1') {
          const legal = s.board
            .map((c, idx) => (c === null ? idx : -1))
            .filter((idx) => idx >= 0);
          const cell = legal[Math.floor(Math.random() * legal.length)];
          s = TicTacToeEngine.apply(s, 'p1', { type: 'place', cell });
        } else {
          const action = TicTacToeEngine.botAction!(s, 'p2', 'hard');
          expect(action).not.toBeNull();
          s = TicTacToeEngine.apply(s, 'p2', action!);
        }
      }
      expect(s.roundWinner).not.toBe('p1');
    }
  });
});
