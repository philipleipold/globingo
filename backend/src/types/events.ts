import type { Player } from "./games.js";

// Realtime notifications per game; the REST API stays the source of truth.
export type ServerToClientEvents = {
  "player:joined": (player: Player) => void;
  // A player opened their first or closed their last connection to the game.
  "player:connected": (playerId: string) => void;
  "player:disconnected": (playerId: string) => void;
  // The host stayed away too long: this player is the host now.
  "host:changed": (playerId: string) => void;
  // A player saved a spot: only who and how many items they have found now.
  "finding:submitted": (playerId: string, found: number) => void;
  // The host started: everyone moves from the lobby into the game.
  "game:started": () => void;
  // The round ended (last item found or time up): everyone moves to the review.
  "review:started": () => void;
  // The host moved the review: everyone shows the view at this step.
  "review:changed": (step: number) => void;
  // A player voted on a finding: everyone reloads the review to see the new count.
  "vote:changed": (findingId: string) => void;
  // The host completed the review: everyone moves to the results.
  "game:finished": () => void;
};

export type ClientToServerEvents = {
  // Players send their token so the server knows they are connected.
  "game:join": (gameId: string, playerToken: string | null, joined: () => void) => void;
};
