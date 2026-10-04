import { asc, eq } from "drizzle-orm";
import type { FindingInput } from "../../types/findings.js";
import type { Executor } from "../index.js";
import { findings, players } from "../schema.js";

const findingColumns = {
  id: findings.id,
  bingoItemId: findings.bingoItemId,
  panoId: findings.panoId,
  heading: findings.heading,
  pitch: findings.pitch,
  zoom: findings.zoom,
  submittedAt: findings.submittedAt,
};

// Returns undefined when the player already has a finding for this item.
export async function insertFinding(
  db: Executor,
  playerId: string,
  input: FindingInput,
) {
  const [finding] = await db
    .insert(findings)
    .values({ playerId, ...input })
    .onConflictDoNothing({
      target: [findings.playerId, findings.bingoItemId],
    })
    .returning(findingColumns);
  return finding;
}

export async function findFindingsByPlayer(db: Executor, playerId: string) {
  return db
    .select(findingColumns)
    .from(findings)
    .where(eq(findings.playerId, playerId))
    .orderBy(asc(findings.submittedAt));
}

// Every player's findings in the game, for the review.
export async function findFindingsByGame(db: Executor, gameId: string) {
  return db
    .select({ ...findingColumns, playerId: findings.playerId })
    .from(findings)
    .innerJoin(players, eq(players.id, findings.playerId))
    .where(eq(players.gameId, gameId))
    .orderBy(asc(findings.submittedAt));
}
