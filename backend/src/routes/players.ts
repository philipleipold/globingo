import { Router } from "express";
import { joinGame } from "../services/player-service.js";
import { gameParams } from "../validation/games.js";
import { joinGameBody } from "../validation/players.js";

// Mounted at /api/games/:gameId/players; mergeParams exposes :gameId.
export const playersRouter = Router({ mergeParams: true });

playersRouter.post("/", async (req, res) => {
  const { gameId } = gameParams.parse(req.params);
  const { name } = joinGameBody.parse(req.body);
  res.status(201).json(await joinGame(gameId, name));
});
