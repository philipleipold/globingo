import { db } from "../db/index.js";
import { findPlayerIdByToken } from "../db/queries/players.js";
import { emitToGame } from "../sockets/index.js";

// Open connections per player; a player with several tabs stays connected until the last one closes.
// ponytail: in memory, so it only works with one backend process; move to Redis when scaling out.
const connections = new Map<string, Set<string>>();

export function isConnected(playerId: string): boolean {
  return connections.has(playerId);
}

// Returns the player the connection belongs to, or undefined for an unknown token.
export async function connectPlayer(
  gameId: string,
  playerToken: string,
  connectionId: string,
): Promise<string | undefined> {
  const playerId = await findPlayerIdByToken(db, gameId, playerToken);
  if (!playerId) return undefined;

  const open = connections.get(playerId) ?? new Set<string>();
  const wasConnected = open.size > 0;
  open.add(connectionId);
  connections.set(playerId, open);
  if (!wasConnected) emitToGame(gameId, "player:connected", playerId);
  return playerId;
}

export function disconnectPlayer(gameId: string, playerId: string, connectionId: string): void {
  const open = connections.get(playerId);
  if (!open?.delete(connectionId) || open.size > 0) return;

  connections.delete(playerId);
  emitToGame(gameId, "player:disconnected", playerId);
}
