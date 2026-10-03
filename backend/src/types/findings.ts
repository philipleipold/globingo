// The Street View state a player submits; see AGENTS.md for why there are no coordinates.
export type FindingInput = {
  bingoItemId: string;
  panoId: string;
  heading: number;
  pitch: number;
  zoom: number;
};

export type Finding = FindingInput & {
  id: string;
  submittedAt: Date;
};
