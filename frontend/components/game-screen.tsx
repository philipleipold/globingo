"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BingoBoard } from "@/components/bingo-board";
import { GameMap } from "@/components/game-map";
import { GameMessage } from "@/components/game-message";
import { getFindings } from "@/lib/api";
import { loadPlayerId } from "@/lib/player";
import type { BingoItem, GameStatus } from "@/types/games";

// Holds which items the player has found, shared by the map and the board.
export function GameScreen(props: { gameId: string; status: GameStatus; items: BingoItem[] }) {
  const { gameId, items } = props;
  const [foundIds, setFoundIds] = useState<string[]>([]);
  // Also set when a save is rejected because another player already ended the round.
  const [roundEnded, setRoundEnded] = useState(props.status !== "PLAYING");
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

  // The backend ends the round as soon as a player has found every item.
  // ponytail: placeholder until the review page (PLGEO-53) exists; other players only notice on their next save or reload until realtime updates arrive.
  if (roundEnded || foundIds.length === items.length) {
    return (
      <GameMessage title="Round over" text="Every item has been found. The review follows here soon.">
        <Link
          href="/"
          className="flex h-12 items-center rounded-full bg-primary px-6 font-bold text-on-primary hover:bg-primary-hover"
        >
          New game
        </Link>
      </GameMessage>
    );
  }

  function markFound(itemId: string) {
    setFoundIds((ids) => (ids.includes(itemId) ? ids : [...ids, itemId]));
  }

  return (
    <div className="flex h-dvh flex-col bg-map md:flex-row">
      <main className="min-h-0 flex-1">
        <GameMap
          gameId={gameId}
          items={items}
          foundIds={foundIds}
          onFound={markFound}
          onRoundOver={() => setRoundEnded(true)}
        />
      </main>
      <BingoBoard items={items} foundIds={foundIds} />
    </div>
  );
}
