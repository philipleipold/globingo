import type { gameStatus } from "../db/schema.js";

export type GameStatus = (typeof gameStatus.enumValues)[number];

export type BingoItem = {
  id: string;
  text: string;
  position: number;
};

// Public game state; visible to every player of the game.
export type Game = {
  id: string;
  status: GameStatus;
  endsAt: Date | null;
  items: BingoItem[];
};

// What the timer needs to know about a game; roundMinutes is null without a timer.
export type RoundState = {
  status: GameStatus;
  startedAt: Date | null;
  roundMinutes: number | null;
};

// Only returned to the creator: playerId identifies them in later requests.
export type CreateGameResult = {
  gameId: string;
  playerId: string;
};
