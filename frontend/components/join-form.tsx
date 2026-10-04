"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Icon } from "@/components/icon";
import { NameField } from "@/components/name-field";
import { ApiError, joinGame } from "@/lib/api";
import { loadPlayerId, savePlayer } from "@/lib/player";

export function JoinForm({ gameId }: { gameId: string }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Already in this game in this browser: skip the form.
  useEffect(() => {
    if (loadPlayerId(gameId)) router.replace(`/games/${gameId}`);
  }, [gameId, router]);

  const trimmedName = name.trim();
  const ready = trimmedName !== "";

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!ready || joining) return;

    setJoining(true);
    setError(null);
    try {
      savePlayer(gameId, await joinGame(gameId, trimmedName));
      router.push(`/games/${gameId}`);
    } catch (error) {
      setError(joinErrorMessage(error));
      setJoining(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-1 flex-col gap-6 sm:flex-none sm:gap-8">
      <NameField value={name} onChange={setName} />
      <div className="mt-auto flex flex-col gap-3 sm:mt-0">
        <button
          type="submit"
          disabled={!ready || joining}
          className="flex h-14 items-center justify-center gap-2.5 rounded-full bg-primary text-[17px] font-bold text-on-primary hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-primary"
        >
          {joining ? "Joining…" : "Join game"}
          {ready && !joining && (
            <Icon size={20} strokeWidth={2.5}>
              <path d="M5 12h14M12 5l7 7-7 7" />
            </Icon>
          )}
        </button>
        {(error || !ready) && (
          <p role={error ? "alert" : undefined} className="text-center text-sm text-muted">
            {error ?? "Enter your name to join."}
          </p>
        )}
      </div>
    </form>
  );
}

function joinErrorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return "Could not join. Please try again.";
  switch (error.code) {
    case "NAME_TAKEN":
      return "Someone in this game already has that name.";
    case "GAME_FULL":
      return "This game is full.";
    case "GAME_NOT_IN_LOBBY":
      return "This game has already started.";
    default:
      return "Could not join. Please try again.";
  }
}
