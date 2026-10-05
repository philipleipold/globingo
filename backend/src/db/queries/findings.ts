import { and, asc, count, eq, sql } from "drizzle-orm";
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

// A player's second finding for the same item replaces the first.
// insert ... returning of a single row always yields exactly one row
export async function upsertFinding(
  db: Executor,
  playerId: string,
  input: FindingInput,
) {
  const [finding] = await db
    .insert(findings)
    .values({ playerId, ...input })
    .onConflictDoUpdate({
      target: [findings.playerId, findings.bingoItemId],
      set: {
        panoId: input.panoId,
        heading: input.heading,
        pitch: input.pitch,
        zoom: input.zoom,
        submittedAt: sql`now()`,
      },
    })
    .returning(findingColumns);
  return finding!;
}

export async function findFindingsByPlayer(db: Executor, playerId: string) {
  return db
    .select(findingColumns)
    .from(findings)
    .where(eq(findings.playerId, playerId))
    .orderBy(asc(findings.submittedAt));
}

// How many items each player has found; players without findings are missing.
export async function countFindingsByGame(db: Executor, gameId: string) {
  return db
    .select({ playerId: findings.playerId, found: count() })
    .from(findings)
    .innerJoin(players, eq(players.id, findings.playerId))
    .where(eq(players.gameId, gameId))
    .groupBy(findings.playerId);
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

// Who submitted the finding; undefined when it is not part of this game.
export async function findFindingOwner(
  db: Executor,
  gameId: string,
  findingId: string,
): Promise<string | undefined> {
  const [finding] = await db
    .select({ playerId: findings.playerId })
    .from(findings)
    .innerJoin(players, eq(players.id, findings.playerId))
    .where(and(eq(findings.id, findingId), eq(players.gameId, gameId)));
  return finding?.playerId;
}
