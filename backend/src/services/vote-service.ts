import { db } from "../db/index.js";
import { findFindingOwner } from "../db/queries/findings.js";
import { findGameById } from "../db/queries/games.js";
import { upsertVote } from "../db/queries/votes.js";
import { AppError, gameNotFound } from "../errors.js";
import { emitToGame } from "../sockets/index.js";
import { endRoundIfExpired } from "./game-service.js";
import { requirePlayer } from "./player-service.js";
import { findFindingIdAtStep } from "./review-service.js";

// Players judge the finding the review shows and may change their mind until the host moves on.
export async function voteOnFinding(
  gameId: string,
  playerToken: string,
  findingId: string,
  accepted: boolean,
): Promise<void> {
  const game = await findGameById(db, gameId);
  if (!game) throw gameNotFound();

  const playerId = await requirePlayer(db, gameId, playerToken);
  if ((await endRoundIfExpired(gameId, game)) !== "REVIEW") {
    throw new AppError(409, "GAME_NOT_IN_REVIEW", "Votes can only be cast during the review.");
  }
  const ownerId = await findFindingOwner(db, gameId, findingId);
  if (!ownerId) {
    throw new AppError(404, "FINDING_NOT_FOUND", "Finding not found in this game.");
  }
  if (ownerId === playerId) {
    throw new AppError(403, "OWN_FINDING", "You cannot vote on your own finding.");
  }
  if ((await findFindingIdAtStep(gameId, game.reviewStep)) !== findingId) {
    throw new AppError(409, "FINDING_NOT_SHOWN", "You can only vote on the finding shown right now.");
  }

  await upsertVote(db, findingId, playerId, accepted);
  emitToGame(gameId, "vote:changed", findingId);
}
