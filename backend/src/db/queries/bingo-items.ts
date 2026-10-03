import { and, asc, eq } from "drizzle-orm";
import type { Executor } from "../index.js";
import { bingoItems } from "../schema.js";

// Positions are 1..n in the given order.
export async function insertBingoItems(
  db: Executor,
  gameId: string,
  texts: string[],
): Promise<void> {
  await db
    .insert(bingoItems)
    .values(texts.map((text, index) => ({ gameId, text, position: index + 1 })));
}

export async function findBingoItemsByGame(db: Executor, gameId: string) {
  return db
    .select({
      id: bingoItems.id,
      text: bingoItems.text,
      position: bingoItems.position,
    })
    .from(bingoItems)
    .where(eq(bingoItems.gameId, gameId))
    .orderBy(asc(bingoItems.position));
}

export async function isBingoItemInGame(
  db: Executor,
  gameId: string,
  bingoItemId: string,
): Promise<boolean> {
  const [item] = await db
    .select({ id: bingoItems.id })
    .from(bingoItems)
    .where(and(eq(bingoItems.id, bingoItemId), eq(bingoItems.gameId, gameId)));
  return item !== undefined;
}
