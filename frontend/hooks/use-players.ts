"use client";

import { useState } from "react";
import type { Player, ServerToClientEvents } from "@/types/games";

type PlayerEvents = Pick<
  ServerToClientEvents,
  "player:joined" | "player:connected" | "player:disconnected" | "host:changed"
>;

// Keeps the player list current; pass the events on to useGameEvents
// and the list of a freshly loaded game to setPlayers.
export function usePlayers(
  initial: Player[],
): [Player[], PlayerEvents, (players: Player[]) => void] {
  const [players, setPlayers] = useState(initial);

  function setConnected(playerId: string, connected: boolean) {
    setPlayers((list) =>
      list.map((player) => (player.id === playerId ? { ...player, connected } : player)),
    );
  }

  return [
    players,
    {
      "player:joined": (player) =>
        setPlayers((list) => (list.some((p) => p.id === player.id) ? list : [...list, player])),
      "player:connected": (playerId) => setConnected(playerId, true),
      "player:disconnected": (playerId) => setConnected(playerId, false),
      "host:changed": (playerId) =>
        setPlayers((list) => list.map((player) => ({ ...player, isHost: player.id === playerId }))),
    },
    setPlayers,
  ];
}
