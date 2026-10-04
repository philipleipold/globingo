// The secret token that authenticates the player; it is kept per game in the browser.
function storageKey(gameId: string): string {
  return `geobingo:token:${gameId}`;
}

export function savePlayerToken(gameId: string, playerToken: string): void {
  localStorage.setItem(storageKey(gameId), playerToken);
}

export function loadPlayerToken(gameId: string): string | null {
  return localStorage.getItem(storageKey(gameId));
}
