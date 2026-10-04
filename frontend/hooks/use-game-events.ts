"use client";

import { useEffect, useRef } from "react";
import { loadPlayerToken } from "@/lib/player";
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
    // The token tells the server this player is connected.
    const join = () => socket.emit("game:join", gameId, loadPlayerToken(gameId));
    // One listener for every event, so new events need no extra wiring here.
    const dispatch = (event: string, ...args: unknown[]) => {
      const handler = handlersRef.current[event as keyof Handlers] as
        | ((...args: unknown[]) => void)
        | undefined;
      handler?.(...args);
    };

    if (socket.connected) join();
    socket.on("connect", join);
    socket.onAny(dispatch);
    return () => {
      socket.off("connect", join);
      socket.offAny(dispatch);
    };
  }, [gameId]);
}
