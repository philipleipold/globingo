import { eq } from "drizzle-orm";
import type { Executor } from "../index.js";
import { players, votes } from "../schema.js";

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

// Every vote on the game's findings, for the review.
export async function findVotesByGame(db: Executor, gameId: string) {
  return db
    .select({
      findingId: votes.findingId,
      playerId: votes.voterPlayerId,
      accepted: votes.accepted,
    })
    .from(votes)
    .innerJoin(players, eq(players.id, votes.voterPlayerId))
    .where(eq(players.gameId, gameId));
}
