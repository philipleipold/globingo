import { db, type Executor } from "../db/index.js";
import { lockGame } from "../db/queries/games.js";
import {
  findPlayerIdByToken,
  findPlayersByGame,
  insertPlayer,
} from "../db/queries/players.js";
import { AppError, gameNotFound } from "../errors.js";
import { emitToGame } from "../sockets/index.js";
import type { JoinGameResult } from "../types/games.js";

const MAX_PLAYERS = 8;

// Resolves the secret token to the player's public id.
export async function requirePlayer(
  executor: Executor,
  gameId: string,
  playerToken: string,
): Promise<string> {
  const playerId = await findPlayerIdByToken(executor, gameId, playerToken);
  if (!playerId) {
    throw new AppError(403, "NOT_A_PLAYER", "You are not a player in this game.");
  }
  return playerId;
}

// Joining is only open in the lobby; the lock keeps concurrent joins from
// overfilling the game or taking the same name.
export async function joinGame(gameId: string, name: string): Promise<JoinGameResult> {
  const result = await db.transaction(async (tx) => {
    const game = await lockGame(tx, gameId);
    if (!game) throw gameNotFound();
    if (game.status !== "LOBBY") {
      throw new AppError(409, "GAME_NOT_IN_LOBBY", "The game has already started.");
    }

    const players = await findPlayersByGame(tx, gameId);
    if (players.length >= MAX_PLAYERS) {
      throw new AppError(409, "GAME_FULL", `A game has at most ${MAX_PLAYERS} players.`);
    }
    if (players.some((player) => player.name.toLowerCase() === name.toLowerCase())) {
      throw new AppError(409, "NAME_TAKEN", "Someone in this game already has that name.");
    }

    const player = await insertPlayer(tx, gameId, name);
    return { playerId: player.id, playerToken: player.token };
  });

  // Only after the commit, so nobody hears about a join that was rolled back.
  emitToGame(gameId, "player:joined", {
    id: result.playerId,
    name,
    isHost: false,
    // Connects right after, when the browser joins the room.
    connected: false,
    found: 0,
  });
  return result;
}
