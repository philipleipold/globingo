import { db } from "../db/index.js";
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
import { AppError, gameNotFound } from "../errors.js";
import type { Finding, FindingInput } from "../types/findings.js";
import { emitToGame } from "../sockets/index.js";
import { isRoundExpired } from "./game-service.js";
import { requirePlayer } from "./player-service.js";

// Finding the last item ends the round for everyone.
export async function submitFinding(
  gameId: string,
  playerToken: string,
  input: FindingInput,
): Promise<Finding> {
  const { finding, playerId, foundCount, roundEnded } = await db.transaction(async (tx) => {
    // The lock keeps findings out once another player has ended the round.
    const game = await lockGame(tx, gameId);
    if (!game) throw gameNotFound();
    const playerId = await requirePlayer(tx, gameId, playerToken);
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
    const roundEnded = found.length === items.length && (await setGameInReview(tx, gameId));
    return { finding, playerId, foundCount: found.length, roundEnded };
  });

  // After the commit, so nobody is sent to a review that was rolled back.
  // Only the count goes out: what and where stays hidden until the review.
  emitToGame(gameId, "finding:submitted", playerId, foundCount);
  if (roundEnded) emitToGame(gameId, "review:started");
  return finding;
}

// Only the player's own findings: others stay hidden until the review.
export async function getOwnFindings(
  gameId: string,
  playerToken: string,
): Promise<Finding[]> {
  if (!(await findGameById(db, gameId))) throw gameNotFound();
  const playerId = await requirePlayer(db, gameId, playerToken);
  return findFindingsByPlayer(db, playerId);
}
