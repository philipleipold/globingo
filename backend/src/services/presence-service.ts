import { db } from "../db/index.js";
import { findGameById, replaceGameHost } from "../db/queries/games.js";
import { findPlayerIdByToken, findPlayersByGame } from "../db/queries/players.js";
import { emitToGame } from "../sockets/index.js";

// How long the host may be away before another player takes over.
const HOST_AWAY_MS = 30_000;

// Open connections per player and since when the player is connected without a break;
// a player with several tabs stays connected until the last one closes.
// ponytail: in memory, so it only works with one backend process; move to Redis when scaling out.
const connections = new Map<string, { ids: Set<string>; since: number }>();
const awayTimers = new Map<string, NodeJS.Timeout>();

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

  const open = connections.get(playerId);
  if (open) {
    open.ids.add(connectionId);
    return playerId;
  }

  connections.set(playerId, { ids: new Set([connectionId]), since: Date.now() });
  clearTimeout(awayTimers.get(playerId));
  awayTimers.delete(playerId);
  emitToGame(gameId, "player:connected", playerId);
  return playerId;
}

export function disconnectPlayer(gameId: string, playerId: string, connectionId: string): void {
  const open = connections.get(playerId);
  if (!open?.ids.delete(connectionId) || open.ids.size > 0) return;

  connections.delete(playerId);
  emitToGame(gameId, "player:disconnected", playerId);
  awayTimers.set(
    playerId,
    setTimeout(() => {
      awayTimers.delete(playerId);
      handOverHostIfAway(gameId, playerId).catch((error: unknown) =>
        console.error("Could not hand over the host", error),
      );
    }, HOST_AWAY_MS),
  );
}

// The player connected the longest becomes host.
// ponytail: with nobody connected the role stays with the absent host; hand it to the next one who connects if that turns out to matter.
async function handOverHostIfAway(gameId: string, playerId: string): Promise<void> {
  if (isConnected(playerId)) return;
  const game = await findGameById(db, gameId);
  if (game?.hostPlayerId !== playerId) return;

  const players = await findPlayersByGame(db, gameId);
  const [next] = players
    .flatMap((player) => {
      const open = connections.get(player.id);
      return open ? [{ id: player.id, since: open.since }] : [];
    })
    .sort((a, b) => a.since - b.since);
  // The host may have come back while the players were loaded.
  if (!next || isConnected(playerId)) return;

  if (await replaceGameHost(db, gameId, playerId, next.id)) {
    emitToGame(gameId, "host:changed", next.id);
  }
}
