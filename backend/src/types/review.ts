import type { Finding } from "./findings.js";
import type { BingoItem } from "./games.js";

export type ReviewFinding = Finding & { playerId: string };

// An array per item, so more players fit in without changing the shape.
export type ReviewItem = BingoItem & { findings: ReviewFinding[] };
