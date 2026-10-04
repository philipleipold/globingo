import { z } from "zod";
import { playerName } from "./players.js";

export const createGameBody = z.object({
  // The host's name.
  name: playerName,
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

export const gameParams = z.object({ gameId: z.uuid() });

// Accepts lower case, so a code read out loud can be typed in any case.
export const codeParams = z.object({
  code: z.string().trim().toUpperCase().length(5),
});
