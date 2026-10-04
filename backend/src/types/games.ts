import type { gameStatus } from "../db/schema.js";

export type GameStatus = (typeof gameStatus.enumValues)[number];

export type BingoItem = {
  id: string;
  text: string;
  position: number;
};

// Public view of a player; the token stays secret.
export type Player = {
  id: string;
  name: string;
  isHost: boolean;
  // Has an open connection to the game right now.
  connected: boolean;
  // How many items the player has found; never which ones.
  found: number;
};

// Public game state; visible to every player of the game.
export type Game = {
  id: string;
  code: string;
  status: GameStatus;
  // Null when the round has no timer or has not started.
  remainingMs: number | null;
  // Index of the view the review shows: item × player, players in join order.
  reviewStep: number;
  items: BingoItem[];
  players: Player[];
};

// What the timer needs to know about a game; roundMinutes is null without a timer.
export type RoundState = {
  status: GameStatus;
  startedAt: Date | null;
  roundMinutes: number | null;
};

// Only returned to the player it belongs to: the token authenticates them in later requests.
export type JoinGameResult = {
  playerId: string;
  playerToken: string;
};

export type CreateGameResult = JoinGameResult & { gameId: string };
