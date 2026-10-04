import { z } from "zod";

export const completeReviewBody = z.object({ playerId: z.uuid() });
