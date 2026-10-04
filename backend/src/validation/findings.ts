import { z } from "zod";

export const submitFindingBody = z.object({
  playerId: z.uuid(),
  bingoItemId: z.uuid(),
  panoId: z.string().trim().min(1).max(255),
  // Normalized to 0..360 so equal views are stored the same way.
  heading: z.number().transform((heading) => ((heading % 360) + 360) % 360),
  pitch: z.number().min(-90).max(90),
  zoom: z.number().min(0).max(5),
});

export const getFindingsQuery = z.object({ playerId: z.uuid() });
