import type { Finding } from "./findings.js";
import type { BingoItem } from "./games.js";

export type Vote = { playerId: string; accepted: boolean };

// accepted: not more no than yes votes, so a finding without votes or with a tie counts.
export type ReviewFinding = Finding & { playerId: string; votes: Vote[]; accepted: boolean };

// An array per item, so more players fit in without changing the shape.
export type ReviewItem = BingoItem & { findings: ReviewFinding[] };
