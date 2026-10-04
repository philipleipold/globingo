// The secret token authenticates the player; the public id tells them apart from others.
// Both are kept per game in the browser.
function tokenKey(gameId: string): string {
  return `geobingo:token:${gameId}`;
}

function idKey(gameId: string): string {
  return `geobingo:player:${gameId}`;
}

// Only the newest game is kept, so the entries of old games do not pile up.
export function savePlayer(gameId: string, player: { playerId: string; playerToken: string }): void {
  for (const key of Object.keys(localStorage)) {
    if (key.startsWith("geobingo:")) localStorage.removeItem(key);
  }
  localStorage.setItem(tokenKey(gameId), player.playerToken);
  localStorage.setItem(idKey(gameId), player.playerId);
}

export function loadPlayerToken(gameId: string): string | null {
  return localStorage.getItem(tokenKey(gameId));
}

export function loadPlayerId(gameId: string): string | null {
  return localStorage.getItem(idKey(gameId));
}
