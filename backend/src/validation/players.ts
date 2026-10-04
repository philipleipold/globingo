import { z } from "zod";

// Node lowercases header names.
export const playerTokenHeader = z.object({ "x-player-token": z.uuid() });
