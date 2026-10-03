import { db } from "../db/index.js";
import {
  findBingoItemsByGame,
  insertBingoItems,
} from "../db/queries/bingo-items.js";
import {
  findGameById,
  insertGame,
  setGameHost,
  setGameStarted,
} from "../db/queries/games.js";
import { insertPlayer } from "../db/queries/players.js";
import { AppError } from "../errors.js";
import type { CreateGameResult, Game } from "../types/games.js";

// The game starts in LOBBY; the creating player becomes the host.
export async function createGame(items: string[]): Promise<CreateGameResult> {
  return db.transaction(async (tx) => {
    const gameId = await insertGame(tx);
    const playerId = await insertPlayer(tx, gameId);
    await setGameHost(tx, gameId, playerId);
    await insertBingoItems(tx, gameId, items);
    return { gameId, playerId };
  });
}

export async function getGame(gameId: string): Promise<Game> {
  const game = await findGameById(db, gameId);
  if (!game) throw gameNotFound();

  const items = await findBingoItemsByGame(db, gameId);
  return { id: game.id, status: game.status, items };
}

// ponytail: read-check-update without a lock; two concurrent starts both set PLAYING, which is harmless.
export async function startGame(gameId: string, playerId: string): Promise<void> {
  const game = await findGameById(db, gameId);
  if (!game) throw gameNotFound();

  if (game.hostPlayerId !== playerId) {
    throw new AppError(403, "NOT_HOST", "Only the host can start the game.");
  }
  if (game.status !== "LOBBY") {
    throw new AppError(409, "GAME_NOT_IN_LOBBY", "The game has already started.");
  }

  await setGameStarted(db, gameId);
}

function gameNotFound(): AppError {
  return new AppError(404, "GAME_NOT_FOUND", "Game not found.");
}
