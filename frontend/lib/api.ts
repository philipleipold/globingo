import type {
  CreateGameResult,
  Finding,
  Game,
  ReviewItem,
  StreetViewState,
} from "@/types/games";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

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

// roundMinutes is null for a round without a time limit.
export function createGame(
  items: string[],
  roundMinutes: number | null,
): Promise<CreateGameResult> {
  return request("/api/games", {
    method: "POST",
    body: JSON.stringify({ items, roundMinutes }),
  });
}

export function getGame(gameId: string): Promise<Game> {
  return request(`/api/games/${gameId}`);
}

export function startGame(gameId: string, playerId: string): Promise<void> {
  return request(`/api/games/${gameId}/start`, {
    method: "POST",
    body: JSON.stringify({ playerId }),
  });
}

// Only the requesting player's own findings.
export function getFindings(gameId: string, playerId: string): Promise<Finding[]> {
  return request(`/api/games/${gameId}/findings?playerId=${encodeURIComponent(playerId)}`);
}

export function submitFinding(
  gameId: string,
  playerId: string,
  bingoItemId: string,
  view: StreetViewState,
): Promise<Finding> {
  return request(`/api/games/${gameId}/findings`, {
    method: "POST",
    body: JSON.stringify({ playerId, bingoItemId, ...view }),
  });
}

// Only available once the round has ended.
export function getReview(gameId: string): Promise<ReviewItem[]> {
  return request(`/api/games/${gameId}/review`);
}

// Host only; moves the game from REVIEW to FINISHED.
export function completeReview(gameId: string, playerId: string): Promise<void> {
  return request(`/api/games/${gameId}/review/complete`, {
    method: "POST",
    body: JSON.stringify({ playerId }),
  });
}
