import { db } from "../db/index.js";
import { findBingoItemsByGame } from "../db/queries/bingo-items.js";
import { findFindingsByGame } from "../db/queries/findings.js";
import { findGameById, setGameFinished, setReviewStep } from "../db/queries/games.js";
import { findPlayersByGame } from "../db/queries/players.js";
import { AppError, gameNotFound } from "../errors.js";
import type { ReviewItem } from "../types/review.js";
import { emitToGame } from "../sockets/index.js";
import { endRoundIfExpired } from "./game-service.js";
import { requirePlayer } from "./player-service.js";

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
  return items.map((item) => ({
    ...item,
    findings: findings.filter((finding) => finding.bingoItemId === item.id),
  }));
}

// Only the host ends the review, so every player gets the same end.
export async function completeReview(gameId: string, playerToken: string): Promise<void> {
  const game = await findGameById(db, gameId);
  if (!game) throw gameNotFound();

  const playerId = await requirePlayer(db, gameId, playerToken);
  if (game.hostPlayerId !== playerId) {
    throw new AppError(403, "NOT_HOST", "Only the host can complete the review.");
  }
  await endRoundIfExpired(gameId, game);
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
  await endRoundIfExpired(gameId, game);
  const items = await findBingoItemsByGame(db, gameId);
  const players = await findPlayersByGame(db, gameId);
  if (step >= items.length * players.length) {
    throw new AppError(400, "INVALID_REVIEW_STEP", "The review has no view at this step.");
  }
  if (!(await setReviewStep(db, gameId, step))) {
    throw new AppError(409, "GAME_NOT_IN_REVIEW", "Only a game in review can be moved.");
  }
  emitToGame(gameId, "review:changed", step);
}
