import { db } from "../db/index.js";
import { insertBingoItems } from "../db/queries/bingo-items.js";
import { insertGame, setGameHost } from "../db/queries/games.js";
import { insertPlayer } from "../db/queries/players.js";

export type CreatedGame = {
  gameId: string;
  playerId: string;
};

// The game starts in LOBBY; the creating player becomes the host.
export async function createGame(items: string[]): Promise<CreatedGame> {
  return db.transaction(async (tx) => {
    const gameId = await insertGame(tx);
    const playerId = await insertPlayer(tx, gameId);
    await setGameHost(tx, gameId, playerId);
    await insertBingoItems(tx, gameId, items);
    return { gameId, playerId };
  });
}
