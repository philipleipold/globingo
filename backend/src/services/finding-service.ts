import { db, type Executor } from "../db/index.js";
import {
  findBingoItemsByGame,
  isBingoItemInGame,
} from "../db/queries/bingo-items.js";
import { findFindingsByPlayer, insertFinding } from "../db/queries/findings.js";
import {
  findGameById,
  lockGame,
  setGameInReview,
} from "../db/queries/games.js";
import { isPlayerInGame } from "../db/queries/players.js";
import { AppError, gameNotFound } from "../errors.js";
import type { Finding, FindingInput } from "../types/findings.js";
import { isRoundExpired } from "./game-service.js";

// Finding the last item ends the round for everyone.
export async function submitFinding(
  gameId: string,
  playerId: string,
  input: FindingInput,
): Promise<Finding> {
  return db.transaction(async (tx) => {
    // The lock keeps findings out once another player has ended the round.
    const game = await lockGame(tx, gameId);
    if (!game) throw gameNotFound();
    await assertPlayerInGame(tx, gameId, playerId);
    // An expired round is not saved here: the error rolls the transaction back, the next load saves it.
    if (game.status !== "PLAYING" || isRoundExpired(game)) {
      throw new AppError(409, "GAME_NOT_PLAYING", "Findings can only be submitted while the game is running.");
    }
    if (!(await isBingoItemInGame(tx, gameId, input.bingoItemId))) {
      throw new AppError(404, "BINGO_ITEM_NOT_FOUND", "Bingo item not found in this game.");
    }

    // The unique constraint decides, so two concurrent submissions cannot both succeed.
    const finding = await insertFinding(tx, playerId, input);
    if (!finding) {
      throw new AppError(409, "FINDING_EXISTS", "You already submitted a finding for this item.");
    }

    const items = await findBingoItemsByGame(tx, gameId);
    const found = await findFindingsByPlayer(tx, playerId);
    if (found.length === items.length) await setGameInReview(tx, gameId);
    return finding;
  });
}

// Only the player's own findings: others stay hidden until the review.
export async function getOwnFindings(
  gameId: string,
  playerId: string,
): Promise<Finding[]> {
  if (!(await findGameById(db, gameId))) throw gameNotFound();
  await assertPlayerInGame(db, gameId, playerId);
  return findFindingsByPlayer(db, playerId);
}

async function assertPlayerInGame(
  executor: Executor,
  gameId: string,
  playerId: string,
): Promise<void> {
  if (!(await isPlayerInGame(executor, gameId, playerId))) {
    throw new AppError(403, "NOT_A_PLAYER", "You are not a player in this game.");
  }
}
