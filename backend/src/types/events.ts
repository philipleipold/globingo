import type { Player } from "./games.js";

// Realtime notifications per game; the REST API stays the source of truth.
export type ServerToClientEvents = {
  "player:joined": (player: Player) => void;
};

export type ClientToServerEvents = {
  "game:join": (gameId: string) => void;
};
