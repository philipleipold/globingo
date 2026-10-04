"use client";

import { useEffect, useState } from "react";
import { BingoBoard } from "@/components/bingo-board";
import { GameMap } from "@/components/game-map";
import { getFindings } from "@/lib/api";
import { loadPlayerId } from "@/lib/player";
import type { BingoItem } from "@/types/games";

// Holds which items the player has found, shared by the map and the board.
export function GameScreen({ gameId, items }: { gameId: string; items: BingoItem[] }) {
  const [foundIds, setFoundIds] = useState<string[]>([]);
  const [loadError, setLoadError] = useState<unknown>(null);
  // Loaded from the backend so the board survives a reload.
  useEffect(() => {
    const playerId = loadPlayerId(gameId);
    if (!playerId) return;

    let cancelled = false;
    getFindings(gameId, playerId).then(
      (findings) => {
        if (!cancelled) setFoundIds(findings.map((finding) => finding.bingoItemId));
      },
      (error: unknown) => {
        if (!cancelled) setLoadError(error);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [gameId]);

  // Rendering throws so the route's error.tsx shows its retry screen.
  if (loadError) throw loadError;

  function markFound(itemId: string) {
    setFoundIds((ids) => (ids.includes(itemId) ? ids : [...ids, itemId]));
  }

  return (
    <div className="flex h-dvh flex-col bg-map md:flex-row">
      <main className="min-h-0 flex-1">
        <GameMap gameId={gameId} items={items} foundIds={foundIds} onFound={markFound} />
      </main>
      <BingoBoard items={items} foundIds={foundIds} />
    </div>
  );
}
