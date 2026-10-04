import { Router } from "express";
import { createGame, getGame, startGame } from "../services/game-service.js";
import { createGameBody, gameParams } from "../validation/games.js";
import { playerTokenHeader } from "../validation/players.js";

export const gamesRouter = Router();

gamesRouter.post("/", async (req, res) => {
  const { name, items, roundMinutes } = createGameBody.parse(req.body);
  res.status(201).json(await createGame(name, items, roundMinutes ?? null));
});

gamesRouter.get("/:gameId", async (req, res) => {
  const { gameId } = gameParams.parse(req.params);
  res.json(await getGame(gameId));
});

gamesRouter.post("/:gameId/start", async (req, res) => {
  const { gameId } = gameParams.parse(req.params);
  const { "x-player-token": playerToken } = playerTokenHeader.parse(req.headers);
  await startGame(gameId, playerToken);
  res.status(204).end();
});
