import { Router } from "express";
import { z } from "zod";
import { createGame, getGame } from "../services/game-service.js";
import { createGameBody, gameParams } from "../validation/games.js";

export const gamesRouter = Router();

gamesRouter.post("/", async (req, res) => {
  const body = createGameBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({
      error: { code: "INVALID_ITEMS", message: z.prettifyError(body.error) },
    });
    return;
  }

  const game = await createGame(body.data.items);
  res.status(201).json(game);
});

gamesRouter.get("/:gameId", async (req, res) => {
  const params = gameParams.safeParse(req.params);
  const game = params.success ? await getGame(params.data.gameId) : null;
  if (!game) {
    res.status(404).json({
      error: { code: "GAME_NOT_FOUND", message: "Game not found." },
    });
    return;
  }

  res.json(game);
});
