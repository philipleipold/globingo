import type { Executor } from "../db/index.js";
import { findPlayerIdByToken } from "../db/queries/players.js";
import { AppError } from "../errors.js";

// Resolves the secret token to the player's public id.
export async function requirePlayer(
  executor: Executor,
  gameId: string,
  playerToken: string,
): Promise<string> {
  const playerId = await findPlayerIdByToken(executor, gameId, playerToken);
  if (!playerId) {
    throw new AppError(403, "NOT_A_PLAYER", "You are not a player in this game.");
  }
  return playerId;
}
