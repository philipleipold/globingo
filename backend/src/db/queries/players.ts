import { and, eq } from "drizzle-orm";
import type { Executor } from "../index.js";
import { players } from "../schema.js";

export async function insertPlayer(
  db: Executor,
  gameId: string,
): Promise<string> {
  const [player] = await db
    .insert(players)
    .values({ gameId })
    .returning({ id: players.id });
  return player!.id;
}

export async function isPlayerInGame(
  db: Executor,
  gameId: string,
  playerId: string,
): Promise<boolean> {
  const [player] = await db
    .select({ id: players.id })
    .from(players)
    .where(and(eq(players.id, playerId), eq(players.gameId, gameId)));
  return player !== undefined;
}
