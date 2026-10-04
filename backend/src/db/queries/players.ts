import { and, eq } from "drizzle-orm";
import type { Executor } from "../index.js";
import { players } from "../schema.js";

export async function insertPlayer(db: Executor, gameId: string) {
  const [player] = await db
    .insert(players)
    .values({ gameId })
    .returning({ id: players.id, token: players.token });
  return player!;
}

export async function findPlayerIdByToken(
  db: Executor,
  gameId: string,
  token: string,
): Promise<string | undefined> {
  const [player] = await db
    .select({ id: players.id })
    .from(players)
    .where(and(eq(players.token, token), eq(players.gameId, gameId)));
  return player?.id;
}
