import { db } from "../db/index.js";
import { isBingoItemInGame } from "../db/queries/bingo-items.js";
import { findFindingsByPlayer, insertFinding } from "../db/queries/findings.js";
import { findGameById } from "../db/queries/games.js";
import { isPlayerInGame } from "../db/queries/players.js";
import { AppError } from "../errors.js";
import type { Finding, FindingInput } from "../types/findings.js";

export async function submitFinding(
  gameId: string,
  playerId: string,
  input: FindingInput,
): Promise<Finding> {
  const game = await findGameForPlayer(gameId, playerId);
  if (game.status !== "PLAYING") {
    throw new AppError(409, "GAME_NOT_PLAYING", "Findings can only be submitted while the game is running.");
  }
  if (!(await isBingoItemInGame(db, gameId, input.bingoItemId))) {
    throw new AppError(404, "BINGO_ITEM_NOT_FOUND", "Bingo item not found in this game.");
  }

  // The unique constraint decides, so two concurrent submissions cannot both succeed.
  const finding = await insertFinding(db, playerId, input);
  if (!finding) {
    throw new AppError(409, "FINDING_EXISTS", "You already submitted a finding for this item.");
  }
  return finding;
}

// Only the player's own findings: others stay hidden until the review.
export async function getOwnFindings(
  gameId: string,
  playerId: string,
): Promise<Finding[]> {
  await findGameForPlayer(gameId, playerId);
  return findFindingsByPlayer(db, playerId);
}

async function findGameForPlayer(gameId: string, playerId: string) {
  const game = await findGameById(db, gameId);
  if (!game) throw new AppError(404, "GAME_NOT_FOUND", "Game not found.");

  if (!(await isPlayerInGame(db, gameId, playerId))) {
    throw new AppError(403, "NOT_A_PLAYER", "You are not a player in this game.");
  }
  return game;
}
