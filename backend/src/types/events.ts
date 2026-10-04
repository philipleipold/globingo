import type { Player } from "./games.js";

// Realtime notifications per game; the REST API stays the source of truth.
export type ServerToClientEvents = {
  "player:joined": (player: Player) => void;
  // The host started: everyone moves from the lobby into the game.
  "game:started": () => void;
  // The round ended (last item found or time up): everyone moves to the review.
  "review:started": () => void;
  // The host moved the review: everyone shows the item at this index.
  "review:changed": (step: number) => void;
  // The host completed the review: everyone moves to the results.
  "game:finished": () => void;
};

export type ClientToServerEvents = {
  "game:join": (gameId: string) => void;
};
