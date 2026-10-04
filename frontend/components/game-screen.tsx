"use client";

import { redirect } from "next/navigation";
import { useEffect, useState } from "react";
import { BingoBoard } from "@/components/bingo-board";
import { GameMap } from "@/components/game-map";
import { useGameEvents } from "@/hooks/use-game-events";
import { usePlayerId } from "@/hooks/use-player-id";
import { usePlayers } from "@/hooks/use-players";
import { getFindings } from "@/lib/api";
import { loadPlayerToken } from "@/lib/player";
import type { BingoItem, GameStatus, Player } from "@/types/games";

// Holds which items the player has found, shared by the map and the board.
export function GameScreen(props: {
  gameId: string;
  status: GameStatus;
  remainingMs: number | null;
  items: BingoItem[];
  players: Player[];
}) {
  const { gameId, remainingMs, items } = props;
  const [players, playerEvents, setPlayers] = usePlayers(props.players);
  const playerId = usePlayerId(gameId);
  const [foundIds, setFoundIds] = useState<string[]>([]);
  // Also set by review:started, or when a save is rejected because the round already ended.
  const [roundEnded, setRoundEnded] = useState(
    props.status === "REVIEW" || props.status === "FINISHED",
  );
  const [loadError, setLoadError] = useState<unknown>(null);
  // Loaded from the backend so the board survives a reload.
  useEffect(() => {
    const playerToken = loadPlayerToken(gameId);
    if (!playerToken) return;

    let cancelled = false;
    getFindings(gameId, playerToken).then(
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

  // Someone found every item or the time ran out on the server.
  useGameEvents(gameId, { ...playerEvents, "review:started": () => setRoundEnded(true) }, (game) => {
    setPlayers(game.players);
    if (game.status !== "PLAYING") setRoundEnded(true);
  });

  // The review page asks the server, which ends the round once the time is up.
  useEffect(() => {
    if (remainingMs === null) return;
    const timeout = setTimeout(() => setRoundEnded(true), remainingMs);
    return () => clearTimeout(timeout);
  }, [remainingMs]);

  // Rendering throws so the route's error.tsx shows its retry screen.
  if (loadError) throw loadError;

  // The backend ends the round as soon as a player has found every item.
  if (roundEnded || foundIds.length === items.length) {
    redirect(`/games/${gameId}/review`);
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
      <BingoBoard
        items={items}
        foundIds={foundIds}
        remainingMs={remainingMs}
        players={players}
        playerId={playerId}
      />
    </div>
  );
}
