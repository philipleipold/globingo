"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Icon } from "@/components/icon";
import { createGame } from "@/lib/api";
import { savePlayer } from "@/lib/player";

// Same limit as the backend.
const MAX_NAME = 20;

// Creates the game; items and timer are set up in the lobby.
export function StartForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const trimmedName = name.trim();
  const ready = trimmedName !== "";

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!ready || submitting) return;

    setSubmitting(true);
    setError(null);
    try {
      const { gameId, ...player } = await createGame(trimmedName);
      savePlayer(gameId, player);
      router.push(`/games/${gameId}`);
    } catch {
      setError("Could not create the game. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-1 flex-col gap-6 sm:flex-none sm:gap-8"
    >
      <section className="flex min-h-15 items-center gap-3 rounded-3xl border bg-surface py-2 pr-2 pl-4 sm:pl-6">
        <label htmlFor="player-name" className="shrink-0 font-bold">
          Your name
        </label>
        <input
          id="player-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Shown to other players"
          maxLength={MAX_NAME}
          autoComplete="nickname"
          className="h-11 min-w-0 flex-1 rounded-2xl border-[1.5px] bg-background px-3.5 font-medium outline-none placeholder:text-muted/80 focus:border-primary"
        />
      </section>

      <div className="mt-auto flex flex-col gap-3 sm:mt-0">
        <button
          type="submit"
          disabled={!ready || submitting}
          className="flex h-14 items-center justify-center gap-2.5 rounded-full bg-primary text-[17px] font-bold text-on-primary hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-primary"
        >
          {submitting ? "Creating…" : "Create game"}
          {ready && !submitting && (
            <Icon size={20} strokeWidth={2.5}>
              <path d="M5 12h14M12 5l7 7-7 7" />
            </Icon>
          )}
        </button>
        {(error || !ready) && (
          <p role={error ? "alert" : undefined} className="text-center text-sm text-muted">
            {error ?? "Enter your name to create a game."}
          </p>
        )}
      </div>
    </form>
  );
}
