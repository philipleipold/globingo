import type { Executor } from "../index.js";
import { votes } from "../schema.js";

// A second vote by the same player replaces the first.
export async function upsertVote(
  db: Executor,
  findingId: string,
  voterPlayerId: string,
  accepted: boolean,
) {
  await db
    .insert(votes)
    .values({ findingId, voterPlayerId, accepted })
    .onConflictDoUpdate({
      target: [votes.findingId, votes.voterPlayerId],
      set: { accepted },
    });
}
