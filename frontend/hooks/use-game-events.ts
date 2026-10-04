"use client";

import { useEffect, useRef } from "react";
import { getGame } from "@/lib/api";
import { loadPlayerToken } from "@/lib/player";
import { getSocket } from "@/lib/socket";
import type { Game, ServerToClientEvents } from "@/types/games";

type Handlers = Partial<ServerToClientEvents>;

// Joins the game's room and calls the handlers for its events.
// onSync gets the current game after every join, so changes missed while
// loading the page or while the connection was lost are caught up.
export function useGameEvents(
  gameId: string,
  handlers: Handlers,
  onSync?: (game: Game) => void,
): void {
  // Latest callbacks without re-subscribing on every render.
  const callbacksRef = useRef({ handlers, onSync });
  useEffect(() => {
    callbacksRef.current = { handlers, onSync };
  });

  useEffect(() => {
    const socket = getSocket();
    let active = true;
    const sync = async () => {
      if (!callbacksRef.current.onSync) return;
      try {
        const game = await getGame(gameId);
        if (active) callbacksRef.current.onSync?.(game);
      } catch {
        // Nothing to catch up with now; the next event or a reload brings the state.
      }
    };
    // Also fires after a reconnect, when the server has forgotten the room.
    // The token tells the server this player is connected.
    const join = () => socket.emit("game:join", gameId, loadPlayerToken(gameId), sync);
    // One listener for every event, so new events need no extra wiring here.
    const dispatch = (event: string, ...args: unknown[]) => {
      const handler = callbacksRef.current.handlers[event as keyof Handlers] as
        | ((...args: unknown[]) => void)
        | undefined;
      handler?.(...args);
    };

    if (socket.connected) join();
    socket.on("connect", join);
    socket.onAny(dispatch);
    return () => {
      active = false;
      socket.off("connect", join);
      socket.offAny(dispatch);
    };
  }, [gameId]);
}
