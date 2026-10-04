"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Icon } from "@/components/icon";
import { NameField } from "@/components/name-field";
import { createGame } from "@/lib/api";
import { savePlayer } from "@/lib/player";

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
      <NameField value={name} onChange={setName} />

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
