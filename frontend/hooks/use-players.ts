"use client";

import { useState } from "react";
import type { Player, ServerToClientEvents } from "@/types/games";

type PlayerEvents = Pick<
  ServerToClientEvents,
  | "player:joined"
  | "player:connected"
  | "player:disconnected"
  | "host:changed"
  | "finding:submitted"
>;

// Keeps the player list current; pass the events on to useGameEvents
// and the list of a freshly loaded game to setPlayers.
export function usePlayers(
  initial: Player[],
): [Player[], PlayerEvents, (players: Player[]) => void] {
  const [players, setPlayers] = useState(initial);

  function update(playerId: string, change: Partial<Player>) {
    setPlayers((list) =>
      list.map((player) => (player.id === playerId ? { ...player, ...change } : player)),
    );
  }

  return [
    players,
    {
      "player:joined": (player) =>
        setPlayers((list) => (list.some((p) => p.id === player.id) ? list : [...list, player])),
      "player:connected": (playerId) => update(playerId, { connected: true }),
      "player:disconnected": (playerId) => update(playerId, { connected: false }),
      "host:changed": (playerId) =>
        setPlayers((list) => list.map((player) => ({ ...player, isHost: player.id === playerId }))),
      "finding:submitted": (playerId, found) => update(playerId, { found }),
    },
    setPlayers,
  ];
}
