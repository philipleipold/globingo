import { and, asc, eq } from "drizzle-orm";
import type { Executor } from "../index.js";
import { players } from "../schema.js";

// insert ... returning of a single row always yields exactly one row
export async function insertPlayer(db: Executor, gameId: string, name: string) {
  const [player] = await db
    .insert(players)
    .values({ gameId, name })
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

// In the order they joined; never selects the token.
export async function findPlayersByGame(db: Executor, gameId: string) {
  return db
    .select({ id: players.id, name: players.name })
    .from(players)
    .where(eq(players.gameId, gameId))
    .orderBy(asc(players.createdAt));
}
