import { z } from "zod";
import { playerName } from "./players.js";

export const createGameBody = z.object({
  // The host's name.
  name: playerName,
});

// The host sets up the round in the lobby and sends it along with the start.
export const startGameBody = z.object({
  items: z
    .array(z.string().trim().min(1).max(60))
    .min(1)
    .max(10)
    .refine(
      (items) =>
        new Set(items.map((item) => item.toLowerCase())).size === items.length,
      "Items must be unique.",
    ),
  // Omitted or null: the round has no timer.
  roundMinutes: z.number().int().min(1).max(120).nullish(),
});

// Index into the game's item × player views; the service checks the upper bound.
export const reviewStepBody = z.object({ step: z.number().int().min(0) });

export const gameParams = z.object({ gameId: z.uuid() });

// Accepts lower case, so a code read out loud can be typed in any case.
export const codeParams = z.object({
  code: z.string().trim().toUpperCase().length(5),
});
