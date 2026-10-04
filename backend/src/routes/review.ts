import { Router } from "express";
import { completeReview, getReview } from "../services/review-service.js";
import { gameParams } from "../validation/games.js";
import { completeReviewBody } from "../validation/review.js";

// Mounted at /api/games/:gameId/review; mergeParams exposes :gameId.
export const reviewRouter = Router({ mergeParams: true });

reviewRouter.get("/", async (req, res) => {
  const { gameId } = gameParams.parse(req.params);
  res.json(await getReview(gameId));
});

reviewRouter.post("/complete", async (req, res) => {
  const { gameId } = gameParams.parse(req.params);
  const { playerId } = completeReviewBody.parse(req.body);
  await completeReview(gameId, playerId);
  res.status(204).end();
});
