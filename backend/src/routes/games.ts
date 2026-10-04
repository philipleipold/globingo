import { Router } from "express";
import { createGame, getGame, startGame } from "../services/game-service.js";
import {
  createGameBody,
  gameParams,
  startGameBody,
} from "../validation/games.js";

export const gamesRouter = Router();

gamesRouter.post("/", async (req, res) => {
  const { items, roundMinutes } = createGameBody.parse(req.body);
  res.status(201).json(await createGame(items, roundMinutes ?? null));
});

gamesRouter.get("/:gameId", async (req, res) => {
  const { gameId } = gameParams.parse(req.params);
  res.json(await getGame(gameId));
});

gamesRouter.post("/:gameId/start", async (req, res) => {
  const { gameId } = gameParams.parse(req.params);
  const { playerId } = startGameBody.parse(req.body);
  await startGame(gameId, playerId);
  res.status(204).end();
});
