"use client";

import { useEffect, useState } from "react";

// Counts down from the time the server reported as left.
export function RoundTimer({ remainingMs }: { remainingMs: number }) {
  // Null until mounted, so server and browser render the same markup.
  const [left, setLeft] = useState<number | null>(null);

  useEffect(() => {
    const deadline = Date.now() + remainingMs;
    const interval = setInterval(() => {
      setLeft(Math.max(0, deadline - Date.now()));
    }, 250);
    return () => clearInterval(interval);
  }, [remainingMs]);

  if (left === null) return null;

  const seconds = Math.ceil(left / 1000);
  const lastMinute = seconds <= 60;
  return (
    <span
      role="timer"
      aria-label={`${formatTime(seconds)} left`}
      className={`flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-sm font-bold tabular-nums ${lastMinute ? "bg-secondary text-on-secondary" : "bg-surface-muted"}`}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="13" r="8" />
        <path d="M12 9v4l2 2M10 2h4" />
      </svg>
      {formatTime(seconds)}
    </span>
  );
}

// m:ss, e.g. 9:05 or 120:00
function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, "0")}`;
}
