import { and, eq, ne } from "drizzle-orm";
import type { Executor } from "../index.js";
import { games } from "../schema.js";

// Returns undefined when the code is already taken.
export async function insertGame(
  db: Executor,
  code: string,
): Promise<string | undefined> {
  const [game] = await db
    .insert(games)
    .values({ code })
    .onConflictDoNothing({ target: games.code })
    .returning({ id: games.id });
  return game?.id;
}

export async function setGameHost(
  db: Executor,
  gameId: string,
  playerId: string,
): Promise<void> {
  await db
    .update(games)
    .set({ hostPlayerId: playerId })
    .where(eq(games.id, gameId));
}

export async function findGameById(db: Executor, gameId: string) {
  const [game] = await db
    .select({
      id: games.id,
      code: games.code,
      status: games.status,
      hostPlayerId: games.hostPlayerId,
      startedAt: games.startedAt,
      roundMinutes: games.roundMinutes,
      reviewStep: games.reviewStep,
    })
    .from(games)
    .where(eq(games.id, gameId));
  return game;
}

export async function setGameStarted(
  db: Executor,
  gameId: string,
  roundMinutes: number | null,
): Promise<void> {
  await db
    .update(games)
    .set({ status: "PLAYING", startedAt: new Date(), roundMinutes })
    .where(eq(games.id, gameId));
}

// Locks the game row until the transaction ends, so changes to one game run one after another.
export async function lockGame(db: Executor, gameId: string) {
  const [game] = await db
    .select({
      status: games.status,
      hostPlayerId: games.hostPlayerId,
      startedAt: games.startedAt,
      roundMinutes: games.roundMinutes,
    })
    .from(games)
    .where(eq(games.id, gameId))
    .for("update");
  return game;
}

// Only moves a running game, so it never overwrites a finished one.
// Returns whether this call ended the round.
export async function setGameInReview(
  db: Executor,
  gameId: string,
): Promise<boolean> {
  const updated = await db
    .update(games)
    .set({ status: "REVIEW" })
    .where(and(eq(games.id, gameId), eq(games.status, "PLAYING")))
    .returning({ id: games.id });
  return updated.length > 0;
}

// Returns undefined unless the game was in REVIEW, so it finishes only once.
export async function setGameFinished(db: Executor, gameId: string) {
  const [game] = await db
    .update(games)
    .set({ status: "FINISHED" })
    .where(and(eq(games.id, gameId), eq(games.status, "REVIEW")))
    .returning({ id: games.id });
  return game;
}

// Only moves a game in review, so a finished game keeps its last step.
// Returns whether the step was saved.
// Only while the given player is still host and the game is not over.
export async function replaceGameHost(
  db: Executor,
  gameId: string,
  currentHostId: string,
  newHostId: string,
): Promise<boolean> {
  const updated = await db
    .update(games)
    .set({ hostPlayerId: newHostId })
    .where(
      and(
        eq(games.id, gameId),
        eq(games.hostPlayerId, currentHostId),
        ne(games.status, "FINISHED"),
      ),
    )
    .returning({ id: games.id });
  return updated.length > 0;
}

export async function setReviewStep(
  db: Executor,
  gameId: string,
  step: number,
): Promise<boolean> {
  const updated = await db
    .update(games)
    .set({ reviewStep: step })
    .where(and(eq(games.id, gameId), eq(games.status, "REVIEW")))
    .returning({ id: games.id });
  return updated.length > 0;
}

export async function findGameIdByCode(
  db: Executor,
  code: string,
): Promise<string | undefined> {
  const [game] = await db
    .select({ id: games.id })
    .from(games)
    .where(eq(games.code, code));
  return game?.id;
}
