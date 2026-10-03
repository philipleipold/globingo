// Mirrors backend/src/types/games.ts – keep both in sync.
export type GameStatus = "LOBBY" | "PLAYING" | "REVIEW" | "FINISHED";

export type BingoItem = {
  id: string;
  text: string;
  position: number;
};

export type Game = {
  id: string;
  status: GameStatus;
  items: BingoItem[];
};

export type CreateGameResult = {
  gameId: string;
  playerId: string;
};
