import { db } from "../db/index.js";
import { findBingoItemsByGame } from "../db/queries/bingo-items.js";
import { findFindingsByGame } from "../db/queries/findings.js";
import { findGameById } from "../db/queries/games.js";
import { AppError, gameNotFound } from "../errors.js";
import type { ReviewItem } from "../types/review.js";

// Items in their order, each with every player's findings.
// Like the game itself, readable by anyone who knows the game ID.
export async function getReview(gameId: string): Promise<ReviewItem[]> {
  const game = await findGameById(db, gameId);
  if (!game) throw gameNotFound();

  // Findings stay hidden while the round is running.
  if (game.status !== "REVIEW" && game.status !== "FINISHED") {
    throw new AppError(409, "GAME_NOT_IN_REVIEW", "The review starts when the round has ended.");
  }

  const items = await findBingoItemsByGame(db, gameId);
  const findings = await findFindingsByGame(db, gameId);
  return items.map((item) => ({
    ...item,
    findings: findings.filter((finding) => finding.bingoItemId === item.id),
  }));
}
