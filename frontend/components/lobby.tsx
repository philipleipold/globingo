"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { SettingsForm } from "@/components/settings-form";
import { Wordmark } from "@/components/wordmark";
import { useGameEvents } from "@/hooks/use-game-events";
import { loadPlayerId } from "@/lib/player";
import type { Player } from "@/types/games";

const MAX_PLAYERS = 8;

export function Lobby(props: { gameId: string; code: string; players: Player[] }) {
  const { gameId, code } = props;
  const router = useRouter();
  const [players, setPlayers] = useState(props.players);
  // localStorage only exists in the browser; the server renders without a player.
  const playerId = useSyncExternalStore(
    noSubscribe,
    () => loadPlayerId(gameId),
    () => null,
  );
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ponytail: a join between page load and joining the room is missed until a reload; reloading the state on connect comes with PLGEO-104.
  useGameEvents(gameId, {
    "player:joined": (player) =>
      setPlayers((list) => (list.some((p) => p.id === player.id) ? list : [...list, player])),
    // The server now says PLAYING, so the page renders the game.
    "game:started": () => router.refresh(),
  });

  useEffect(() => {
    if (!copied) return;
    const timeout = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timeout);
  }, [copied]);

  const isHost = players.some((player) => player.id === playerId && player.isHost);

  async function copyInvite() {
    const link = `${window.location.origin}/games/${gameId}/join`;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      setError(`Could not copy the link: ${link}`);
    }
  }

  return (
    <main className="flex flex-1 flex-col px-4 pt-14 pb-6 sm:items-center sm:justify-center sm:p-12">
      <div className="flex w-full max-w-[480px] flex-1 flex-col gap-6 sm:flex-none sm:gap-8">
        <div className="flex flex-col gap-2 sm:gap-3 sm:text-center">
          <Wordmark className="text-[28px] leading-8 tracking-[-0.02em] sm:text-[32px] sm:leading-9" />
          <p className="text-muted sm:text-[17px] sm:leading-[26px]">
            {isHost
              ? "Share the code, set up the round, then start when everyone is in."
              : playerId
                ? "You are in. The host starts the game when everyone is here."
                : "Join to play along. The host starts the game when everyone is here."}
          </p>
        </div>

        <section className="flex flex-col items-center gap-4 rounded-3xl border bg-surface p-6">
          <div className="flex flex-col items-center gap-1">
            <span className="text-xs font-bold tracking-[0.08em] text-muted uppercase">Game code</span>
            <span className="font-display text-5xl leading-[52px] font-extrabold tracking-[0.12em]">
              {code}
            </span>
          </div>
          <button
            type="button"
            onClick={copyInvite}
            className="flex h-11 items-center gap-2 rounded-full border-[1.5px] bg-surface px-5 font-semibold hover:bg-surface-muted"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              {copied ? (
                <path d="M20 6 9 17l-5-5" />
              ) : (
                <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
              )}
            </svg>
            {copied ? "Link copied" : "Copy invite link"}
          </button>
        </section>

        <section className="flex flex-col gap-3 rounded-3xl border bg-surface p-4 sm:gap-4 sm:p-6">
          <div className="flex items-baseline justify-between px-1 sm:px-0">
            <h2 className="text-lg font-bold sm:text-xl">Players</h2>
            <span className="text-sm font-semibold text-muted">
              {players.length} / {MAX_PLAYERS}
            </span>
          </div>
          <ul className="flex flex-col gap-2">
            {players.map((player) => (
              <li
                key={player.id}
                className="flex h-13 items-center gap-2.5 rounded-2xl border-[1.5px] bg-background pr-3 pl-2 sm:gap-3"
              >
                <span
                  aria-hidden="true"
                  className="flex size-[30px] shrink-0 items-center justify-center rounded-full bg-primary-soft text-[13px] font-bold text-primary uppercase sm:size-8 sm:text-sm"
                >
                  {player.name[0]}
                </span>
                <span className="min-w-0 flex-1 truncate font-semibold">
                  {player.name}
                  {player.id === playerId && <span className="font-medium text-muted"> (you)</span>}
                </span>
                {player.isHost && (
                  <span className="rounded-full bg-surface-muted px-2.5 py-1 text-xs font-bold text-muted">Host</span>
                )}
              </li>
            ))}
          </ul>
        </section>

        {isHost ? (
          <SettingsForm gameId={gameId} />
        ) : !playerId ? (
          // Opened in a browser that is not part of the game yet.
          <Link
            href={`/games/${gameId}/join`}
            className="mt-auto flex h-14 items-center justify-center rounded-full bg-primary text-[17px] font-bold text-on-primary hover:bg-primary-hover sm:mt-0"
          >
            Join game
          </Link>
        ) : (
          <p className="mt-auto flex h-14 items-center justify-center rounded-full border bg-surface font-semibold text-muted sm:mt-0">
            Waiting for the host to start…
          </p>
        )}
        {error && (
          <p role="alert" className="text-center text-sm text-muted">
            {error}
          </p>
        )}
      </div>
    </main>
  );
}

// The stored player never changes while the lobby is open.
function noSubscribe(): () => void {
  return () => {};
}
