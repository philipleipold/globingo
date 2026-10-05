// Mirrors backend/src/types/ – keep both in sync.
export type GameStatus = "LOBBY" | "PLAYING" | "REVIEW" | "FINISHED";

export type BingoItem = {
  id: string;
  text: string;
  position: number;
};

export type Player = {
  id: string;
  name: string;
  isHost: boolean;
  // Has an open connection to the game right now.
  connected: boolean;
  found: number;
};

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

export type JoinGameResult = {
  playerId: string;
  playerToken: string;
};

export type CreateGameResult = JoinGameResult & { gameId: string };

// The view a finding stores; see AGENTS.md for why there are no coordinates.
export type StreetViewState = {
  panoId: string;
  heading: number;
  pitch: number;
  zoom: number;
};

export type Finding = StreetViewState & {
  id: string;
  bingoItemId: string;
  submittedAt: string;
};

export type Vote = { playerId: string; accepted: boolean };

// accepted: not more no than yes votes, so a finding without votes or with a tie counts.
export type ReviewFinding = Finding & { playerId: string; votes: Vote[]; accepted: boolean };

// An array per item, so more players fit in without changing the shape.
export type ReviewItem = BingoItem & { findings: ReviewFinding[] };

// Mirrors backend/src/types/events.ts.
export type ServerToClientEvents = {
  "player:joined": (player: Player) => void;
  "player:connected": (playerId: string) => void;
  "player:disconnected": (playerId: string) => void;
  "host:changed": (playerId: string) => void;
  "finding:submitted": (playerId: string, found: number) => void;
  "game:started": () => void;
  "review:started": () => void;
  "review:changed": (step: number) => void;
  "vote:changed": (findingId: string) => void;
  "game:finished": () => void;
};

export type ClientToServerEvents = {
  "game:join": (gameId: string, playerToken: string | null, joined: () => void) => void;
};
