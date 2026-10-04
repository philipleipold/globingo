import { Router } from "express";
import { getOwnFindings, submitFinding } from "../services/finding-service.js";
import { gameParams } from "../validation/games.js";
import { getFindingsQuery, submitFindingBody } from "../validation/findings.js";

// Mounted at /api/games/:gameId/findings; mergeParams exposes :gameId.
export const findingsRouter = Router({ mergeParams: true });

findingsRouter.post("/", async (req, res) => {
  const { gameId } = gameParams.parse(req.params);
  const { playerId, ...input } = submitFindingBody.parse(req.body);
  res.status(201).json(await submitFinding(gameId, playerId, input));
});

// Returns only the requesting player's findings.
findingsRouter.get("/", async (req, res) => {
  const { gameId } = gameParams.parse(req.params);
  const { playerId } = getFindingsQuery.parse(req.query);
  res.json(await getOwnFindings(gameId, playerId));
});
