import { Router } from "express";
import { completeReview, getReview, moveReviewStep } from "../services/review-service.js";
import { gameParams, reviewStepBody } from "../validation/games.js";
import { playerTokenHeader } from "../validation/players.js";

// Mounted at /api/games/:gameId/review; mergeParams exposes :gameId.
export const reviewRouter = Router({ mergeParams: true });

reviewRouter.get("/", async (req, res) => {
  const { gameId } = gameParams.parse(req.params);
  res.json(await getReview(gameId));
});

reviewRouter.post("/complete", async (req, res) => {
  const { gameId } = gameParams.parse(req.params);
  const { "x-player-token": playerToken } = playerTokenHeader.parse(req.headers);
  await completeReview(gameId, playerToken);
  res.status(204).end();
});

reviewRouter.post("/step", async (req, res) => {
  const { gameId } = gameParams.parse(req.params);
  const { "x-player-token": playerToken } = playerTokenHeader.parse(req.headers);
  const { step } = reviewStepBody.parse(req.body);
  await moveReviewStep(gameId, playerToken, step);
  res.status(204).end();
});
