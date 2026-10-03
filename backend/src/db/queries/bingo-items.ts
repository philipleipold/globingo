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
