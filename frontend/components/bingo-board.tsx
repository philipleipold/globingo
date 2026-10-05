"use client";

import { useState } from "react";
import { RoundTimer } from "@/components/round-timer";
import { Wordmark } from "@/components/wordmark";
import type { BingoItem, Player } from "@/types/games";

// Sidebar on desktop, bottom sheet with a collapsible list on mobile.
export function BingoBoard({
  items,
  foundIds,
  remainingMs,
  players,
  playerId,
  canSave,
  savingId,
  onSave,
}: {
  items: BingoItem[];
  foundIds: string[];
  remainingMs: number | null;
  players: Player[];
  playerId: string | null;
  // Saving needs an open Street View; savingId is the item being saved right now.
  canSave: boolean;
  savingId: string | null;
  onSave: (item: BingoItem) => void;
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

      {!canSave && (
        <p className={`px-6 pb-2 text-sm text-muted md:block ${expanded ? "block" : "hidden"}`}>
          Drop into Street View to save a spot.
        </p>
      )}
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
              {/* Saved: a check that turns into the camera on hover, to replace the spot with a better one. */}
              <button
                type="button"
                aria-label={`Replace “${item.text}” with this spot`}
                title={canSave ? `Replace “${item.text}” with this spot` : "Drop into Street View first"}
                onClick={() => onSave(item)}
                disabled={!canSave || savingId !== null}
                className="group -mr-2 flex size-10 shrink-0 items-center justify-center rounded-full border-[1.5px] border-primary text-primary enabled:hover:bg-primary enabled:hover:text-on-primary enabled:focus-visible:bg-primary enabled:focus-visible:text-on-primary disabled:cursor-not-allowed"
              >
                <span className="group-enabled:group-hover:hidden group-enabled:group-focus-visible:hidden">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                </span>
                <span className="hidden group-enabled:group-hover:block group-enabled:group-focus-visible:block">
                  <CameraIcon />
                </span>
              </button>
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
              <button
                type="button"
                aria-label={`Save “${item.text}” here`}
                title={canSave ? `Save “${item.text}” here` : "Drop into Street View first"}
                onClick={() => onSave(item)}
                disabled={!canSave || savingId !== null}
                className="-mr-2 flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-on-primary enabled:hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-40"
              >
                <CameraIcon />
              </button>
            </li>
          ),
        )}
      </ol>

      {/* Only how many items the others have found, never which or where. */}
      {players.length > 1 && (
        <section
          aria-label="Players"
          className={`flex-col gap-2 px-4 pb-4 md:mt-auto md:flex md:pt-2 ${expanded ? "flex" : "hidden"}`}
        >
          <h2 className="px-2 text-sm font-semibold text-muted">Players</h2>
          <ul className="flex flex-col gap-2">
            {players.map((player) => (
              <li
                key={player.id}
                className={`flex h-12 items-center gap-2.5 rounded-2xl border-[1.5px] bg-background pr-4 pl-2 ${player.connected ? "" : "opacity-50"}`}
              >
                <span
                  aria-hidden="true"
                  className="flex size-[30px] shrink-0 items-center justify-center rounded-full bg-primary-soft text-[13px] font-bold text-primary uppercase"
                >
                  {player.name[0]}
                </span>
                <span className="min-w-0 flex-1 truncate font-semibold">
                  {player.name}
                  {player.id === playerId && <span className="font-medium text-muted"> (you)</span>}
                  {!player.connected && <span className="font-medium text-muted"> · offline</span>}
                </span>
                <span className="text-sm font-bold">
                  {player.found} / {items.length}
                  <span className="sr-only"> found</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </aside>
  );
}

function CameraIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
      <circle cx="12" cy="13" r="3" />
    </svg>
  );
}
