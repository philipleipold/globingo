import type {
  CreateGameResult,
  JoinGameResult,
  Finding,
  Game,
  ReviewItem,
  StreetViewState,
} from "@/types/games";

// Server-side renders use API_URL when set: inside Docker or behind the password wall the public URL is not reachable.
const apiUrl =
  (typeof window === "undefined" && process.env.API_URL) ||
  (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000");

// Error response from the backend: { error: { code, message } }.
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${apiUrl}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new ApiError(
      res.status,
      body?.error?.code ?? "UNKNOWN_ERROR",
      body?.error?.message ?? res.statusText,
    );
  }

  return res.status === 204 ? (undefined as T) : res.json();
}

// name is the host's name; the round is set up in the lobby.
export function createGame(name: string): Promise<CreateGameResult> {
  return request("/api/games", {
    method: "POST",
    body: JSON.stringify({ name }),
  });
}

export function getGame(gameId: string): Promise<Game> {
  return request(`/api/games/${gameId}`);
}

// Sent as a header, so the token never ends up in a URL.
function playerHeaders(playerToken: string): HeadersInit {
  return { "X-Player-Token": playerToken };
}

// roundMinutes is null for a round without a time limit.
export function startGame(
  gameId: string,
  playerToken: string,
  items: string[],
  roundMinutes: number | null,
): Promise<void> {
  return request(`/api/games/${gameId}/start`, {
    method: "POST",
    headers: playerHeaders(playerToken),
    body: JSON.stringify({ items, roundMinutes }),
  });
}

// Only the requesting player's own findings.
export function getFindings(gameId: string, playerToken: string): Promise<Finding[]> {
  return request(`/api/games/${gameId}/findings`, {
    headers: playerHeaders(playerToken),
  });
}

export function submitFinding(
  gameId: string,
  playerToken: string,
  bingoItemId: string,
  view: StreetViewState,
): Promise<Finding> {
  return request(`/api/games/${gameId}/findings`, {
    method: "POST",
    headers: playerHeaders(playerToken),
    body: JSON.stringify({ bingoItemId, ...view }),
  });
}

// Only available once the round has ended.
export function getReview(gameId: string): Promise<ReviewItem[]> {
  return request(`/api/games/${gameId}/review`);
}

// Host only; moves the game from REVIEW to FINISHED.
export function completeReview(gameId: string, playerToken: string): Promise<void> {
  return request(`/api/games/${gameId}/review/complete`, {
    method: "POST",
    headers: playerHeaders(playerToken),
  });
}

// Host only; every player's review follows to this step.
export function moveReviewStep(gameId: string, playerToken: string, step: number): Promise<void> {
  return request(`/api/games/${gameId}/review/step`, {
    method: "POST",
    headers: playerHeaders(playerToken),
    body: JSON.stringify({ step }),
  });
}

// Not on your own finding; a second vote replaces the first.
export function voteOnFinding(
  gameId: string,
  playerToken: string,
  findingId: string,
  accepted: boolean,
): Promise<void> {
  return request(`/api/games/${gameId}/findings/${findingId}/vote`, {
    method: "PUT",
    headers: playerHeaders(playerToken),
    body: JSON.stringify({ accepted }),
  });
}

export function joinGame(gameId: string, name: string): Promise<JoinGameResult> {
  return request(`/api/games/${gameId}/players`, {
    method: "POST",
    body: JSON.stringify({ name }),
  });
}

export async function getGameIdByCode(code: string): Promise<string> {
  const { gameId } = await request<{ gameId: string }>(
    `/api/games/code/${encodeURIComponent(code)}`,
  );
  return gameId;
}
