import { db } from "../db/index.js";
import { findBingoItemsByGame } from "../db/queries/bingo-items.js";
import { findFindingsByGame } from "../db/queries/findings.js";
import { findGameById, setGameFinished, setReviewStep } from "../db/queries/games.js";
import { findPlayersByGame } from "../db/queries/players.js";
import { findVotesByGame } from "../db/queries/votes.js";
import { AppError, gameNotFound } from "../errors.js";
import type { ReviewItem, Vote } from "../types/review.js";
import { emitToGame } from "../sockets/index.js";
import { endRoundIfExpired } from "./game-service.js";
import { requirePlayer } from "./player-service.js";
import { isConnected } from "./presence-service.js";

// Items in their order, each with every player's findings.
// Like the game itself, readable by anyone who knows the game ID.
export async function getReview(gameId: string): Promise<ReviewItem[]> {
  const game = await findGameById(db, gameId);
  if (!game) throw gameNotFound();

  // Findings stay hidden while the round is running.
  const status = await endRoundIfExpired(gameId, game);
  if (status !== "REVIEW" && status !== "FINISHED") {
    throw new AppError(409, "GAME_NOT_IN_REVIEW", "The review starts when the round has ended.");
  }

  const items = await findBingoItemsByGame(db, gameId);
  const findings = await findFindingsByGame(db, gameId);
  const votes = await findVotesByGame(db, gameId);
  return items.map((item) => ({
    ...item,
    findings: findings
      .filter((finding) => finding.bingoItemId === item.id)
      .map((finding) => {
        const findingVotes: Vote[] = votes
          .filter((vote) => vote.findingId === finding.id)
          .map(({ playerId, accepted }) => ({ playerId, accepted }));
        return { ...finding, votes: findingVotes, accepted: isAccepted(findingVotes) };
      }),
  }));
}

// Only a majority against a finding rejects it.
function isAccepted(votes: Vote[]): boolean {
  const yes = votes.filter((vote) => vote.accepted).length;
  return votes.length - yes <= yes;
}

// Only the host ends the review, so every player gets the same end.
export async function completeReview(gameId: string, playerToken: string): Promise<void> {
  const game = await findGameById(db, gameId);
  if (!game) throw gameNotFound();

  const playerId = await requirePlayer(db, gameId, playerToken);
  if (game.hostPlayerId !== playerId) {
    throw new AppError(403, "NOT_HOST", "Only the host can complete the review.");
  }
  // Only a running review waits for votes; the status check below handles the rest.
  if ((await endRoundIfExpired(gameId, game)) === "REVIEW") {
    await requireVotes(gameId, game.reviewStep);
  }
  if (!(await setGameFinished(db, gameId))) {
    throw new AppError(409, "GAME_NOT_IN_REVIEW", "Only a game in review can be completed.");
  }
  emitToGame(gameId, "game:finished");
}

// Only the host moves the review, so every player sees the same view.
// Steps go through each item's players in join order: item 1 player 1, item 1 player 2, …
export async function moveReviewStep(gameId: string, playerToken: string, step: number): Promise<void> {
  const game = await findGameById(db, gameId);
  if (!game) throw gameNotFound();

  const playerId = await requirePlayer(db, gameId, playerToken);
  if (game.hostPlayerId !== playerId) {
    throw new AppError(403, "NOT_HOST", "Only the host can move the review.");
  }
  const status = await endRoundIfExpired(gameId, game);
  const { steps } = await loadSteps(gameId);
  if (step >= steps.length) {
    throw new AppError(400, "INVALID_REVIEW_STEP", "The review has no view at this step.");
  }
  // Going back is always fine; going on needs the votes of every step passed.
  if (status === "REVIEW") await requireVotes(gameId, game.reviewStep, step);
  if (!(await setReviewStep(db, gameId, step))) {
    throw new AppError(409, "GAME_NOT_IN_REVIEW", "Only a game in review can be moved.");
  }
  emitToGame(gameId, "review:changed", step);
}

// Every review step's finding in step order; undefined where the player found nothing.
async function loadSteps(gameId: string) {
  const items = await findBingoItemsByGame(db, gameId);
  const players = await findPlayersByGame(db, gameId);
  const findings = await findFindingsByGame(db, gameId);
  const steps = items.flatMap((item) =>
    players.map((player) =>
      findings.find((finding) => finding.bingoItemId === item.id && finding.playerId === player.id),
    ),
  );
  return { players, steps };
}

// The finding everyone sees at this step, the only one open for votes.
export async function findFindingIdAtStep(gameId: string, step: number): Promise<string | undefined> {
  const { steps } = await loadSteps(gameId);
  return steps[step]?.id;
}

// Every connected player except the finder must have voted on the findings shown from step `from` up to `to` (default: the end).
// Disconnected players do not hold the review up.
async function requireVotes(gameId: string, from: number, to?: number): Promise<void> {
  const { players, steps } = await loadSteps(gameId);
  const votes = await findVotesByGame(db, gameId);
  const missing = steps.slice(from, to).some(
    (finding) =>
      finding &&
      players.some(
        (player) =>
          player.id !== finding.playerId &&
          isConnected(player.id) &&
          !votes.some((vote) => vote.findingId === finding.id && vote.playerId === player.id),
      ),
  );
  if (missing) {
    throw new AppError(409, "VOTES_MISSING", "Everyone has to vote before the review goes on.");
  }
}
