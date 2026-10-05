"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { SavedStreetView } from "@/components/saved-street-view";
import { Wordmark } from "@/components/wordmark";
import { useGameEvents } from "@/hooks/use-game-events";
import { usePlayerId } from "@/hooks/use-player-id";
import { usePlayers } from "@/hooks/use-players";
import { ApiError, completeReview, getReview, moveReviewStep, voteOnFinding } from "@/lib/api";
import { loadPlayerToken } from "@/lib/player";
import type { GameStatus, Player, ReviewFinding, ReviewItem } from "@/types/games";

// Steps through the items in their order and, per item, through every player's view.
// While the game is in review the host leads and everyone follows; afterwards
// everyone browses on their own.
export function ReviewScreen(props: {
  gameId: string;
  items: ReviewItem[];
  status: GameStatus;
  step: number;
  players: Player[];
}) {
  const { gameId } = props;
  const [items, setItems] = useState(props.items);
  const [players, playerEvents, setPlayers] = usePlayers(props.players);
  const router = useRouter();
  const synced = props.status === "REVIEW";
  const [step, setStep] = useState(synced ? props.step : 0);
  const playerId = usePlayerId(gameId);
  const isHost = players.some((player) => player.id === playerId && player.isHost);
  const canNavigate = !synced || isHost;
  const [finishing, setFinishing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Same order as the backend: each item once per player, players in join order.
  const viewsPerItem = Math.max(players.length, 1);
  const lastStep = items.length * viewsPerItem - 1;
  const index = Math.floor(step / viewsPerItem);
  const item = items[index];
  const shown = players[step % viewsPerItem];
  const finding = item.findings.find((finding) => finding.playerId === shown?.id);
  // The host goes on once every connected player but the finder has voted; going back is always fine.
  const missingVoters =
    synced && finding
      ? players.filter(
          (player) =>
            player.id !== finding.playerId &&
            player.connected &&
            !finding.votes.some((vote) => vote.playerId === player.id),
        )
      : [];
  const canGoTo = (target: number) => canNavigate && (target <= step || missingVoters.length === 0);

  async function reloadVotes() {
    try {
      setItems(await getReview(gameId));
    } catch {
      // The next vote or a reload brings the votes.
    }
  }

  // The host already shows the step it sent.
  useGameEvents(
    gameId,
    {
      ...playerEvents,
      "review:changed": (step) => {
        if (!isHost) setStep(step);
      },
      "vote:changed": reloadVotes,
      "game:finished": () => router.push(`/games/${gameId}/results`),
    },
    (game) => {
      setPlayers(game.players);
      reloadVotes();
      // Browsing alone after the review keeps the own position.
      if (!synced) return;
      if (game.status === "FINISHED") router.push(`/games/${gameId}/results`);
      else setStep(game.reviewStep);
    },
  );

  async function goTo(target: number) {
    setStep(target);
    if (!synced) return;

    const playerToken = loadPlayerToken(gameId);
    if (!playerToken) return;
    setError(null);
    try {
      await moveReviewStep(gameId, playerToken, target);
    } catch (error) {
      // Stay with the others, who still see the previous view.
      setStep(step);
      setError(
        error instanceof ApiError && error.code === "VOTES_MISSING"
          ? "Everyone has to vote before the review goes on."
          : "Could not show this view to the others. Please try again.",
      );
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
        {!synced && (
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
          {finding && !finding.accepted ? (
            <span className="flex h-8 shrink-0 items-center rounded-full bg-surface-muted px-3 text-[13px] font-bold text-muted md:h-9 md:px-3.5 md:text-sm">
              Rejected
            </span>
          ) : finding ? (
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

        {players.length > 1 && (
          <div role="group" aria-label="Players" className="-mx-4 flex shrink-0 gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0">
            {players.map((player, playerIndex) => {
              const found = item.findings.some((finding) => finding.playerId === player.id);
              const selected = player.id === shown?.id;
              return (
                <button
                  key={player.id}
                  type="button"
                  aria-pressed={selected}
                  aria-label={`${player.name}, ${found ? "found" : "not found"}${player.connected ? "" : ", offline"}`}
                  onClick={() => goTo(index * viewsPerItem + playerIndex)}
                  disabled={!canGoTo(index * viewsPerItem + playerIndex)}
                  className={`flex h-11 shrink-0 items-center gap-2 rounded-full border-[1.5px] pr-4 pl-1.5 font-semibold ${selected ? "border-primary bg-primary-soft text-primary" : "bg-surface enabled:hover:bg-surface-muted"} ${found ? "" : "text-muted"} ${player.connected ? "" : "opacity-50"}`}
                >
                  <span
                    aria-hidden="true"
                    className={`flex size-[30px] items-center justify-center rounded-full text-[13px] font-bold uppercase ${found ? "bg-primary text-on-primary" : "border-2 border-dashed border-muted"}`}
                  >
                    {player.name[0]}
                  </span>
                  {player.name}
                  {player.id === playerId && <span className="font-medium text-muted">(you)</span>}
                </button>
              );
            })}
          </div>
        )}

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
            <span className="text-[15px] leading-[22px] text-muted">
              {players.length > 1 && shown
                ? `${shown.name} saved no spot for this item.`
                : "No spot was saved for this item."}
            </span>
          </div>
        )}

        {finding && (
          <VoteBar
            key={finding.id}
            gameId={gameId}
            finding={finding}
            playerId={playerId}
            canVote={synced && finding.playerId !== playerId}
            missingVoters={missingVoters}
          />
        )}

        {/* Mobile: dots on their own row above the buttons; desktop: dots between them. */}
        <nav aria-label="Review navigation" className="flex flex-wrap gap-3 md:flex-nowrap md:items-center md:justify-between md:gap-4">
          {canNavigate && (
            <button
              type="button"
              onClick={() => goTo(step - 1)}
              disabled={step === 0}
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
                  onClick={() => goTo(dotIndex * viewsPerItem)}
                  disabled={!canGoTo(dotIndex * viewsPerItem)}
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
              {missingVoters.length > 0
                ? "Waiting for everyone to vote…"
                : step < lastStep
                ? "Waiting for the host to continue…"
                : "Waiting for the host to show the results…"}
            </p>
          ) : step < lastStep ? (
            <button
              type="button"
              onClick={() => goTo(step + 1)}
              disabled={!canGoTo(step + 1)}
              className="flex h-13 flex-1 items-center justify-center gap-2 rounded-full border-[1.5px] border-transparent bg-primary font-bold text-on-primary hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-primary md:flex-none md:pr-[18px] md:pl-6"
            >
              Next
              <ArrowRight />
            </button>
          ) : (
            <button
              type="button"
              onClick={showResults}
              disabled={finishing || missingVoters.length > 0}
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

// Everyone but the finder accepts or rejects the finding shown; afterwards only the count remains.
function VoteBar(props: {
  gameId: string;
  finding: ReviewFinding;
  playerId: string | null;
  canVote: boolean;
  missingVoters: Player[];
}) {
  const { gameId, finding, playerId, canVote, missingVoters } = props;
  const [voting, setVoting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const own = finding.votes.find((vote) => vote.playerId === playerId);
  const yes = finding.votes.filter((vote) => vote.accepted).length;
  const no = finding.votes.length - yes;

  async function vote(accepted: boolean) {
    const playerToken = loadPlayerToken(gameId);
    if (!playerToken) return;
    setVoting(true);
    setError(null);
    try {
      // vote:changed reloads the votes for everyone, this player included.
      await voteOnFinding(gameId, playerToken, finding.id, accepted);
    } catch {
      setError("Could not save your vote. Please try again.");
    } finally {
      setVoting(false);
    }
  }

  return (
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
      <p className="text-[15px] font-semibold">
        {canVote ? "Does this count?" : "Votes"}
        <span className="ml-2 font-medium text-muted">
          {yes} accept · {no} reject
          {missingVoters.length > 0 &&
            ` · waiting for ${missingVoters.map((player) => player.name).join(", ")}`}
        </span>
      </p>
      {canVote && (
        <div role="group" aria-label="Your vote" className="flex gap-2">
          {[true, false].map((accepted) => {
            const selected = own?.accepted === accepted;
            return (
              <button
                key={String(accepted)}
                type="button"
                aria-pressed={selected}
                onClick={() => vote(accepted)}
                disabled={voting}
                className={`flex h-11 items-center gap-1.5 rounded-full border-[1.5px] px-4 font-semibold disabled:opacity-40 ${selected ? "border-primary bg-primary-soft text-primary" : "bg-surface enabled:hover:bg-surface-muted"}`}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d={accepted ? "M20 6 9 17l-5-5" : "M18 6 6 18M6 6l12 12"} />
                </svg>
                {accepted ? "Accept" : "Reject"}
              </button>
            );
          })}
        </div>
      )}
      {error && (
        <p role="alert" className="w-full text-sm text-muted">
          {error}
        </p>
      )}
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
  if (error instanceof ApiError && error.code === "VOTES_MISSING") {
    return "Everyone has to vote before the results.";
  }
  return "Could not finish the review. Please try again.";
}
