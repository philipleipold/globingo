/// <reference types="google.maps" />
"use client";

import { redirect } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BingoBoard } from "@/components/bingo-board";
import { GameMap, type Toast } from "@/components/game-map";
import { useGameEvents } from "@/hooks/use-game-events";
import { usePlayerId } from "@/hooks/use-player-id";
import { usePlayers } from "@/hooks/use-players";
import { ApiError, getFindings, submitFinding } from "@/lib/api";
import { loadPlayerToken } from "@/lib/player";
import { readStreetView } from "@/lib/street-view";
import type { BingoItem, GameStatus, Player } from "@/types/games";

// Holds which items the player has found; the board saves what the map's panorama shows.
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
  const panoramaRef = useRef<google.maps.StreetViewPanorama | null>(null);
  const [inStreetView, setInStreetView] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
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

  useEffect(() => {
    if (!toast) return;
    const timeout = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(timeout);
  }, [toast]);

  // Rendering throws so the route's error.tsx shows its retry screen.
  if (loadError) throw loadError;

  // The backend ends the round as soon as a player has found every item.
  if (roundEnded || foundIds.length === items.length) {
    redirect(`/games/${gameId}/review`);
  }

  async function saveFinding(item: BingoItem) {
    const view = panoramaRef.current && readStreetView(panoramaRef.current);
    const playerToken = loadPlayerToken(gameId);
    if (!view || !playerToken) {
      const text = playerToken ? "Drop into Street View first." : "You are not a player in this game.";
      setToast({ text, saved: false });
      return;
    }

    setSavingId(item.id);
    try {
      await submitFinding(gameId, playerToken, item.id, view);
      setToast({ text: `Saved “${item.text}” at this spot`, saved: true });
      setFoundIds((ids) => (ids.includes(item.id) ? ids : [...ids, item.id]));
    } catch (error) {
      if (error instanceof ApiError && error.code === "GAME_NOT_PLAYING") setRoundEnded(true);
      else setToast({ text: saveErrorMessage(error), saved: false });
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="flex h-dvh flex-col bg-map md:flex-row">
      <main className="min-h-0 flex-1">
        <GameMap
          panoramaRef={panoramaRef}
          inStreetView={inStreetView}
          onStreetViewChange={setInStreetView}
          toast={toast}
        />
      </main>
      <BingoBoard
        items={items}
        foundIds={foundIds}
        remainingMs={remainingMs}
        players={players}
        playerId={playerId}
        canSave={inStreetView}
        savingId={savingId}
        onSave={saveFinding}
      />
    </div>
  );
}

function saveErrorMessage(error: unknown): string {
  if (error instanceof ApiError && error.code === "NOT_A_PLAYER") {
    return "You are not a player in this game.";
  }
  return "Could not save. Please try again.";
}
