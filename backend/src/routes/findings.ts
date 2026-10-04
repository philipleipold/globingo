import { Router } from "express";
import { getOwnFindings, submitFinding } from "../services/finding-service.js";
import { gameParams } from "../validation/games.js";
import { submitFindingBody } from "../validation/findings.js";
import { playerTokenHeader } from "../validation/players.js";

// Mounted at /api/games/:gameId/findings; mergeParams exposes :gameId.
export const findingsRouter = Router({ mergeParams: true });

findingsRouter.post("/", async (req, res) => {
  const { gameId } = gameParams.parse(req.params);
  const { "x-player-token": playerToken } = playerTokenHeader.parse(req.headers);
  const input = submitFindingBody.parse(req.body);
  res.status(201).json(await submitFinding(gameId, playerToken, input));
});

// Returns only the requesting player's findings.
findingsRouter.get("/", async (req, res) => {
  const { gameId } = gameParams.parse(req.params);
  const { "x-player-token": playerToken } = playerTokenHeader.parse(req.headers);
  res.json(await getOwnFindings(gameId, playerToken));
});
