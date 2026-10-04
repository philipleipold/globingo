"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ApiError, getGameIdByCode } from "@/lib/api";

const CODE_LENGTH = 5;

// Resolves a code read out by the host and continues on the game's join page.
export function JoinCodeForm() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [looking, setLooking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const trimmed = code.trim();
  const ready = trimmed.length === CODE_LENGTH;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!ready || looking) return;

    setLooking(true);
    setError(null);
    try {
      const gameId = await getGameIdByCode(trimmed);
      router.push(`/games/${gameId}/join`);
    } catch (error) {
      setError(
        error instanceof ApiError && error.status === 404
          ? "No game with this code."
          : "Could not look up the code. Please try again.",
      );
      setLooking(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <div className="flex items-center gap-3 text-sm font-semibold text-muted">
        <span className="h-px flex-1 bg-border" />
        or join a game
        <span className="h-px flex-1 bg-border" />
      </div>
      <div className="flex gap-2">
        <input
          value={code}
          onChange={(event) => setCode(event.target.value.toUpperCase())}
          placeholder="Game code"
          aria-label="Game code"
          maxLength={CODE_LENGTH}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          className="h-13 min-w-0 flex-1 rounded-full border-[1.5px] bg-surface px-5 font-semibold tracking-[0.12em] uppercase outline-none placeholder:tracking-normal placeholder:normal-case placeholder:text-muted/80 focus:border-primary"
        />
        <button
          type="submit"
          disabled={!ready || looking}
          className="h-13 shrink-0 rounded-full border-[1.5px] bg-surface px-6 font-semibold hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-surface"
        >
          {looking ? "Looking…" : "Join"}
        </button>
      </div>
      {error && (
        <p role="alert" className="text-center text-sm text-muted">
          {error}
        </p>
      )}
    </form>
  );
}
