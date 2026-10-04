"use client";

import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { SavedStreetView } from "@/components/saved-street-view";
import { Wordmark } from "@/components/wordmark";
import { useGameEvents } from "@/hooks/use-game-events";
import { ApiError, completeReview, moveReviewStep } from "@/lib/api";
import { loadPlayerId, loadPlayerToken } from "@/lib/player";
import type { GameStatus, ReviewItem } from "@/types/games";

// Steps through the items in their order. While the game is in review the host
// leads and everyone follows; afterwards everyone browses on their own.
export function ReviewScreen(props: {
  gameId: string;
  items: ReviewItem[];
  status: GameStatus;
  step: number;
  hostId: string | null;
}) {
  const { gameId, items, hostId } = props;
  const router = useRouter();
  const synced = props.status === "REVIEW";
  const [index, setIndex] = useState(synced ? props.step : 0);
  // localStorage only exists in the browser; the server renders without a player.
  const playerId = useSyncExternalStore(
    noSubscribe,
    () => loadPlayerId(gameId),
    () => null,
  );
  const isHost = playerId !== null && playerId === hostId;
  const canNavigate = !synced || isHost;
  const [finishing, setFinishing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const item = items[index];
  // ponytail: shows the first finding only; one view per player once games have several.
  const finding = item.findings[0];

  // The host already shows the step it sent.
  useGameEvents(gameId, {
    "review:changed": (step) => {
      if (!isHost) setIndex(step);
    },
    "game:finished": () => router.push(`/games/${gameId}/results`),
  });

  async function goTo(step: number) {
    setIndex(step);
    if (!synced) return;

    const playerToken = loadPlayerToken(gameId);
    if (!playerToken) return;
    setError(null);
    try {
      await moveReviewStep(gameId, playerToken, step);
    } catch {
      setError("Could not show this item to the others. Please try again.");
    }
  }

  async function showResults() {
    const playerToken = loadPlayerToken(gameId);
    if (!playerToken) {
      setError("You are not a player in this game.");
      return;
    }

    setFinishing(true);
    setError(null);
    try {
      await completeReview(gameId, playerToken);
    } catch (error) {
      // Already finished, e.g. when coming back from the results: show them again.
      if (!(error instanceof ApiError && error.code === "GAME_NOT_IN_REVIEW")) {
        setError(completeErrorMessage(error));
        setFinishing(false);
        return;
      }
    }
    router.push(`/games/${gameId}/results`);
  }

  return (
    <div className="flex h-dvh flex-col gap-4 px-4 pb-6 md:gap-5 md:px-10 md:pb-8">
      <header className="flex h-16 shrink-0 items-center justify-between md:h-[72px]">
        <Wordmark className="text-xl leading-6 tracking-[-0.02em] md:text-[22px] md:leading-7" />
        {canNavigate && (
          <button
            type="button"
            onClick={showResults}
            disabled={finishing}
            className="px-1 py-3 text-[15px] font-semibold text-muted hover:text-foreground disabled:opacity-40"
          >
            Skip<span className="max-md:hidden"> to results</span>
          </button>
        )}
      </header>

      <main className="mx-auto flex min-h-0 w-full max-w-[1040px] flex-1 flex-col gap-4 md:gap-5 md:pt-2">
        <div className="flex items-end justify-between gap-3 md:gap-6">
          <div className="flex flex-col gap-2 md:gap-1.5">
            <span className="text-xs font-bold tracking-[0.08em] text-muted uppercase">
              Item {index + 1} of {items.length}
            </span>
            <h1 className="font-display text-[28px] leading-8 font-bold first-letter:uppercase md:text-4xl md:leading-10 md:tracking-[-0.01em]">
              {item.text}
            </h1>
          </div>
          {finding ? (
            <span className="flex h-8 shrink-0 items-center gap-1 rounded-full bg-primary-soft pr-3 pl-2 text-[13px] font-bold text-primary md:h-9 md:gap-1.5 md:pr-3.5 md:pl-2.5 md:text-sm">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M20 6 9 17l-5-5" />
              </svg>
              Found
            </span>
          ) : (
            <span className="flex h-8 shrink-0 items-center rounded-full bg-surface-muted px-3 text-[13px] font-bold text-muted md:h-9 md:px-3.5 md:text-sm">
              Not found
            </span>
          )}
        </div>

        {finding ? (
          <div className="min-h-0 flex-1 overflow-hidden rounded-3xl bg-street">
            <SavedStreetView view={finding} />
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2.5 rounded-3xl border-2 border-dashed bg-surface p-6 text-center md:gap-3">
            <span className="flex size-13 items-center justify-center rounded-full bg-surface-muted text-muted md:size-14">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5M8.5 8.5l5 5M13.5 8.5l-5 5" />
              </svg>
            </span>
            <span className="text-lg leading-[26px] font-bold md:text-xl md:leading-7">Not found</span>
            <span className="text-[15px] leading-[22px] text-muted">No spot was saved for this item.</span>
          </div>
        )}

        {/* Mobile: dots on their own row above the buttons; desktop: dots between them. */}
        <nav aria-label="Review navigation" className="flex flex-wrap gap-3 md:flex-nowrap md:items-center md:justify-between md:gap-4">
          {canNavigate && (
            <button
              type="button"
              onClick={() => goTo(index - 1)}
              disabled={index === 0}
              className="flex h-13 flex-1 items-center justify-center gap-2 rounded-full border-[1.5px] bg-surface font-semibold hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-surface md:flex-none md:pr-6 md:pl-[18px]"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="max-md:hidden">
                <path d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
              Previous
            </button>
          )}
          <div className="order-first flex w-full justify-center gap-0.5 md:order-none md:w-auto md:gap-1">
            {items.map((dot, dotIndex) => {
              const found = dot.findings.length > 0;
              return (
                <button
                  key={dot.id}
                  type="button"
                  aria-label={`Item ${dotIndex + 1}: ${dot.text}, ${found ? "found" : "not found"}`}
                  aria-current={dotIndex === index ? "step" : undefined}
                  onClick={() => goTo(dotIndex)}
                  disabled={!canNavigate}
                  className="flex size-11 items-center justify-center md:size-8"
                >
                  <span
                    className={`size-3 rounded-full border-2 ${found ? "border-primary bg-primary" : "border-muted"} ${dotIndex === index ? "ring-[5px] ring-primary-soft" : ""}`}
                  />
                </button>
              );
            })}
          </div>
          {!canNavigate ? (
            <p className="flex h-13 w-full items-center justify-center font-semibold text-muted md:w-auto">
              {index < items.length - 1
                ? "Waiting for the host to continue…"
                : "Waiting for the host to show the results…"}
            </p>
          ) : index < items.length - 1 ? (
            <button
              type="button"
              onClick={() => goTo(index + 1)}
              className="flex h-13 flex-1 items-center justify-center gap-2 rounded-full border-[1.5px] border-transparent bg-primary font-bold text-on-primary hover:bg-primary-hover md:flex-none md:pr-[18px] md:pl-6"
            >
              Next
              <ArrowRight />
            </button>
          ) : (
            <button
              type="button"
              onClick={showResults}
              disabled={finishing}
              className="flex h-13 flex-1 items-center justify-center gap-2 rounded-full border-[1.5px] border-transparent bg-primary font-bold text-on-primary hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-primary md:flex-none md:pr-[18px] md:pl-6"
            >
              See results
              <ArrowRight />
            </button>
          )}
        </nav>
        {error && (
          <p role="alert" className="text-center text-sm text-muted">
            {error}
          </p>
        )}
      </main>
    </div>
  );
}

function ArrowRight() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="max-md:hidden">
      <path d="M5 12h14M12 5l7 7-7 7" />
    </svg>
  );
}

function completeErrorMessage(error: unknown): string {
  if (error instanceof ApiError && error.code === "NOT_HOST") {
    return "Only the host can finish the review.";
  }
  return "Could not finish the review. Please try again.";
}

// The stored player never changes while the review is open.
function noSubscribe(): () => void {
  return () => {};
}
