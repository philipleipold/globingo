// The backend identifies a player by this id; it is kept per game in the browser.
function storageKey(gameId: string): string {
  return `geobingo:player:${gameId}`;
}

export function savePlayerId(gameId: string, playerId: string): void {
  localStorage.setItem(storageKey(gameId), playerId);
}

export function loadPlayerId(gameId: string): string | null {
  return localStorage.getItem(storageKey(gameId));
}
