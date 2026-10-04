"use client";

import { useEffect, useRef } from "react";
import { getSocket } from "@/lib/socket";
import type { ServerToClientEvents } from "@/types/games";

type Handlers = Partial<ServerToClientEvents>;

// Joins the game's room and calls the handlers for its events.
export function useGameEvents(gameId: string, handlers: Handlers): void {
  // Latest handlers without re-subscribing on every render.
  const handlersRef = useRef(handlers);
  useEffect(() => {
    handlersRef.current = handlers;
  });

  useEffect(() => {
    const socket = getSocket();
    // Also fires after a reconnect, when the server has forgotten the room.
    const join = () => socket.emit("game:join", gameId);
    const onJoined: ServerToClientEvents["player:joined"] = (player) =>
      handlersRef.current["player:joined"]?.(player);

    if (socket.connected) join();
    socket.on("connect", join);
    socket.on("player:joined", onJoined);
    return () => {
      socket.off("connect", join);
      socket.off("player:joined", onJoined);
    };
  }, [gameId]);
}
