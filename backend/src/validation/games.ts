import { z } from "zod";

export const createGameBody = z.object({
  items: z
    .array(z.string().trim().min(1).max(60))
    .min(1)
    .max(10)
    .refine(
      (items) =>
        new Set(items.map((item) => item.toLowerCase())).size === items.length,
      "Items must be unique.",
    ),
});

export const gameParams = z.object({ gameId: z.uuid() });

export const startGameBody = z.object({ playerId: z.uuid() });
