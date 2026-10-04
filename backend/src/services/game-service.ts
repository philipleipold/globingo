import { randomInt } from "node:crypto";
import { db, type Executor } from "../db/index.js";
import {
  findBingoItemsByGame,
  insertBingoItems,
} from "../db/queries/bingo-items.js";
import {
  findGameById,
  findGameIdByCode,
  insertGame,
  lockGame,
  setGameHost,
  setGameInReview,
  setGameStarted,
} from "../db/queries/games.js";
import { countFindingsByGame } from "../db/queries/findings.js";
import { findPlayersByGame, insertPlayer } from "../db/queries/players.js";
import { AppError, gameNotFound } from "../errors.js";
import { emitToGame } from "../sockets/index.js";
import { requirePlayer } from "./player-service.js";
import { isConnected } from "./presence-service.js";
import type {
  CreateGameResult,
  Game,
  GameStatus,
  RoundState,
} from "../types/games.js";

// The game starts in LOBBY; the creating player becomes the host.
// Items and timer follow with the start.
export async function createGame(name: string): Promise<CreateGameResult> {
  return db.transaction(async (tx) => {
    const gameId = await insertGameWithNewCode(tx);
    const player = await insertPlayer(tx, gameId, name);
    await setGameHost(tx, gameId, player.id);
    return { gameId, playerId: player.id, playerToken: player.token };
  });
}

export async function getGame(gameId: string): Promise<Game> {
  const game = await findGameById(db, gameId);
  if (!game) throw gameNotFound();

  const status = await endRoundIfExpired(gameId, game);
  const items = await findBingoItemsByGame(db, gameId);
  const players = await findPlayersByGame(db, gameId);
  const counts = await countFindingsByGame(db, gameId);
  return {
    id: game.id,
    code: game.code,
    status,
    remainingMs: remainingMs(game),
    reviewStep: game.reviewStep,
    items,
    players: players.map((player) => ({
      ...player,
      isHost: player.id === game.hostPlayerId,
      connected: isConnected(player.id),
      found: counts.find((count) => count.playerId === player.id)?.found ?? 0,
    })),
  };
}

export async function getGameIdByCode(code: string): Promise<string> {
  const gameId = await findGameIdByCode(db, code);
  if (!gameId) throw gameNotFound();
  return gameId;
}

// Without 0/O and 1/I, so codes are easy to read out and type.
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

// The unique constraint decides; a taken code just gets a new draw.
async function insertGameWithNewCode(executor: Executor): Promise<string> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = Array.from({ length: 5 }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join("");
    const gameId = await insertGame(executor, code);
    if (gameId) return gameId;
  }
  throw new Error("Could not find a free game code.");
}

// Null while the game has not started or when the round has no timer.
export function roundEndsAt(
  game: Pick<RoundState, "startedAt" | "roundMinutes">,
): Date | null {
  if (!game.startedAt || !game.roundMinutes) return null;
  return new Date(game.startedAt.getTime() + game.roundMinutes * 60_000);
}

// Sent instead of the end time, so the browser counts down without relying on its own clock.
function remainingMs(game: RoundState): number | null {
  const endsAt = roundEndsAt(game);
  if (!endsAt) return null;
  return Math.max(0, endsAt.getTime() - Date.now());
}

// The one rule for the timer: a running round is over once its end has passed.
export function isRoundExpired(game: RoundState): boolean {
  const endsAt = roundEndsAt(game);
  return game.status === "PLAYING" && endsAt !== null && endsAt <= new Date();
}

// Nothing runs when the time is up, so the next access saves the end of the round.
// Runs outside a transaction, so the event only goes out for a saved change.
export async function endRoundIfExpired(
  gameId: string,
  game: RoundState,
): Promise<GameStatus> {
  if (!isRoundExpired(game)) return game.status;
  if (await setGameInReview(db, gameId)) emitToGame(gameId, "review:started");
  return "REVIEW";
}

// The lock makes a second start wait and then fail, so items are written only once.
export async function startGame(
  gameId: string,
  playerToken: string,
  items: string[],
  roundMinutes: number | null,
): Promise<void> {
  await db.transaction(async (tx) => {
    const game = await lockGame(tx, gameId);
    if (!game) throw gameNotFound();

    const playerId = await requirePlayer(tx, gameId, playerToken);
    if (game.hostPlayerId !== playerId) {
      throw new AppError(403, "NOT_HOST", "Only the host can start the game.");
    }
    if (game.status !== "LOBBY") {
      throw new AppError(409, "GAME_NOT_IN_LOBBY", "The game has already started.");
    }

    await insertBingoItems(tx, gameId, items);
    await setGameStarted(tx, gameId, roundMinutes);
  });
  emitToGame(gameId, "game:started");
}
