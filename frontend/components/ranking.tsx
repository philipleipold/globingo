"use client";

import { usePlayerId } from "@/hooks/use-player-id";

export type RankingEntry = { id: string; name: string; found: number };

// Your own score on top, then every player, best first; your row is highlighted.
// entries come sorted best first; a tie shares the rank.
export function Ranking(props: { gameId: string; entries: RankingEntry[]; itemCount: number }) {
  const { entries, itemCount } = props;
  const playerId = usePlayerId(props.gameId);
  const own = entries.find((entry) => entry.id === playerId);

  return (
    <>
      <div className="flex flex-col items-center gap-1 text-center">
        <span className="text-xs font-bold tracking-[0.08em] text-muted uppercase">Game over</span>
        <h1 className="font-display text-[64px] leading-[68px] font-extrabold tracking-[-0.03em] md:text-7xl md:leading-[76px]">
          <span className="text-primary">{own?.found ?? entries[0]?.found ?? 0}</span> / {itemCount}
        </h1>
        <span className="font-semibold text-muted md:text-[17px] md:leading-6">
          {own ? "items found" : "best result"}
        </span>
      </div>

      <ol className="flex flex-col gap-1 rounded-3xl border bg-surface p-2 md:rounded-none md:border-0 md:bg-transparent md:p-0">
        {entries.map((entry) => {
          const rank = entries.findIndex((other) => other.found === entry.found) + 1;
          const isOwn = entry.id === playerId;
          return (
            <li
              key={entry.id}
              className={`flex min-h-12 items-center gap-3 rounded-2xl px-3 md:min-h-11 md:rounded-xl ${isOwn ? "bg-primary-soft" : ""}`}
            >
              <span className={`w-5 text-center font-display font-bold ${isOwn ? "text-primary" : "text-muted"}`}>
                {rank}
              </span>
              <span
                aria-hidden="true"
                className={`flex size-7 shrink-0 items-center justify-center rounded-full text-[13px] font-bold uppercase ${isOwn ? "bg-primary text-on-primary" : "bg-surface-muted text-muted"}`}
              >
                {entry.name[0]}
              </span>
              <span className="min-w-0 flex-1 truncate leading-[22px] font-semibold">
                {entry.name}
                {isOwn && <span className="font-medium text-muted"> (you)</span>}
              </span>
              <span className="text-[13px] font-semibold text-muted">
                {entry.found} / {itemCount}
              </span>
            </li>
          );
        })}
      </ol>
    </>
  );
}
