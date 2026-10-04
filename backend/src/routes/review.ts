import { Router } from "express";
import { getReview } from "../services/review-service.js";
import { gameParams } from "../validation/games.js";

// Mounted at /api/games/:gameId/review; mergeParams exposes :gameId.
export const reviewRouter = Router({ mergeParams: true });

reviewRouter.get("/", async (req, res) => {
  const { gameId } = gameParams.parse(req.params);
  res.json(await getReview(gameId));
});
