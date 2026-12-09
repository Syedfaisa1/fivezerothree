export type GameDifficulty = 'easy' | 'medium' | 'hard';

export type GameMode = 'vs_computer' | 'online' | 'pass_phone';

export interface GamePlayer {
  id: string;
  name: string;
  color: string;
  isBot?: boolean;
  ready?: boolean;
  isHost?: boolean;
  connected?: boolean;
}

export interface GameResult {
  over: boolean;
  winners?: string[];
  scores?: Record<string, number>;
}

/**
 * Unified contract implemented by every game in the Fun Games Hub.
 * Keeping `apply` pure lets the same logic run in online rooms,
 * offline pass-the-phone, vs-computer, and unit tests.
 */
export interface GameEngine<State, Action> {
  id: string;
  minPlayers: number;
  maxPlayers: number;
  init(players: GamePlayer[], settings?: Record<string, unknown>): State;
  validate(state: State, playerId: string, action: Action): boolean;
  apply(state: State, playerId: string, action: Action): State;
  viewFor(state: State, playerId: string): unknown;
  isOver(state: State): GameResult;
  botAction?(state: State, botId: string, level: GameDifficulty): Action | null;
}

export interface GameMeta {
  id: string;
  name: string;
  tagline: string;
  minPlayers: number;
  maxPlayers: number;
  cardBg: string;
  emoji: string;
  supportedModes: GameMode[];
  ready: boolean;
}

export interface RoomChatMessage {
  id: string;
  authorId: string;
  authorName: string;
  text: string;
  time: string;
  isSystem?: boolean;
  reaction?: string;
}
