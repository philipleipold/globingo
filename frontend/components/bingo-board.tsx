"use client";

import { useState } from "react";
import { RoundTimer } from "@/components/round-timer";
import { Wordmark } from "@/components/wordmark";
import type { BingoItem } from "@/types/games";

// Sidebar on desktop, bottom sheet with a collapsible list on mobile.
export function BingoBoard({
  items,
  foundIds,
  remainingMs,
}: {
  items: BingoItem[];
  foundIds: string[];
  remainingMs: number | null;
}) {
  const found = foundIds.length;
  const [expanded, setExpanded] = useState(false);

  const progress = (
    <div aria-hidden="true" className="flex w-full gap-1.5">
      {items.map((item, index) => (
        <span
          key={item.id}
          className={`h-2 flex-1 rounded-full ${index < found ? "bg-primary" : "bg-border"}`}
        />
      ))}
    </div>
  );
  const count = (
    <span className="text-sm font-bold max-md:text-[15px]">
      <span className="text-xl">{found}</span> / {items.length} found
    </span>
  );

  return (
    <aside
      aria-label="Bingo board"
      className="flex max-h-[60dvh] shrink-0 flex-col overflow-y-auto rounded-t-3xl border-t bg-surface md:h-full md:max-h-none md:w-[360px] md:rounded-none md:border-t-0 md:border-l"
    >
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        aria-expanded={expanded}
        className="flex flex-col gap-2.5 px-5 pt-4 pb-3 text-left md:hidden"
      >
        <span className="flex w-full items-center gap-3">
          <span className="flex-1">{count}</span>
          {remainingMs !== null && <RoundTimer remainingMs={remainingMs} />}
          <span className="flex items-center gap-1 text-sm font-semibold text-muted">
            {expanded ? "Hide list" : "Show list"}
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              className={expanded ? "rotate-180" : ""}
            >
              <path d="m18 15-6-6-6 6" />
            </svg>
          </span>
        </span>
        {progress}
      </button>

      <div className="flex flex-col gap-6 px-6 pt-6 pb-5 max-md:hidden">
        <div className="flex items-center justify-between">
          <Wordmark className="text-2xl leading-7 tracking-[-0.02em]" />
          {remainingMs !== null && <RoundTimer remainingMs={remainingMs} />}
        </div>
        <div className="flex flex-col gap-2.5">
          <div className="flex items-baseline justify-between">
            <span className="text-sm font-semibold text-muted">Your bingo</span>
            {count}
          </div>
          {progress}
        </div>
      </div>

      <ol className={`flex-col gap-2 px-4 pb-4 md:flex ${expanded ? "flex" : "hidden"}`}>
        {items.map((item) =>
          foundIds.includes(item.id) ? (
            <li
              key={item.id}
              className="flex min-h-14 items-center gap-3 rounded-2xl border-[1.5px] border-transparent bg-primary-soft py-2 pr-4 pl-2.5"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-on-primary">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M20 6 9 17l-5-5" />
                </svg>
              </span>
              <span className="flex-1 leading-[22px] font-semibold text-muted line-through decoration-primary">
                {item.text}
              </span>
              <span className="text-xs font-bold text-primary">Found</span>
            </li>
          ) : (
            <li
              key={item.id}
              className="flex min-h-14 items-center gap-3 rounded-2xl border-[1.5px] bg-surface py-2 pr-4 pl-2.5"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold text-muted">
                {item.position}
              </span>
              <span className="flex-1 leading-[22px] font-semibold">
                {item.text}
              </span>
            </li>
          ),
        )}
      </ol>
    </aside>
  );
}
