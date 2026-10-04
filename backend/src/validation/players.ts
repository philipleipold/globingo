import { z } from "zod";

// Node lowercases header names.
export const playerTokenHeader = z.object({ "x-player-token": z.uuid() });

export const playerName = z.string().trim().min(1).max(20);

export const joinGameBody = z.object({ name: playerName });
