import { eq } from "drizzle-orm";
import type { Executor } from "../index.js";
import { games } from "../schema.js";

// insert ... returning of a single row always yields exactly one row
export async function insertGame(db: Executor): Promise<string> {
  const [game] = await db.insert(games).values({}).returning({ id: games.id });
  return game!.id;
}

export async function setGameHost(
  db: Executor,
  gameId: string,
  playerId: string,
): Promise<void> {
  await db
    .update(games)
    .set({ hostPlayerId: playerId })
    .where(eq(games.id, gameId));
}
