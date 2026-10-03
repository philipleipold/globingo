import { db } from "../db/index.js";
import {
  findBingoItemsByGame,
  insertBingoItems,
} from "../db/queries/bingo-items.js";
import { findGameById, insertGame, setGameHost } from "../db/queries/games.js";
import { insertPlayer } from "../db/queries/players.js";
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

export async function getGame(gameId: string): Promise<Game | null> {
  const game = await findGameById(db, gameId);
  if (!game) return null;

  const items = await findBingoItemsByGame(db, gameId);
  return { ...game, items };
}
