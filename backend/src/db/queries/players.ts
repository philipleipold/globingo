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
