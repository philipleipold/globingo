"use client";

import { useSyncExternalStore } from "react";
import { loadPlayerId } from "@/lib/player";

// The public id of this browser's player in the game.
// localStorage only exists in the browser; the server renders without a player.
export function usePlayerId(gameId: string): string | null {
  return useSyncExternalStore(
    noSubscribe,
    () => loadPlayerId(gameId),
    () => null,
  );
}

// The stored player never changes while a page is open.
function noSubscribe(): () => void {
  return () => {};
}
