import type { Server } from "socket.io";
import { z } from "zod";
import type {
  ClientToServerEvents,
  ServerToClientEvents,
} from "../types/events.js";

type GameServer = Server<ClientToServerEvents, ServerToClientEvents>;

let io: GameServer | undefined;

function room(gameId: string): string {
  return `game:${gameId}`;
}

// Rooms only receive what GET /api/games/:id shows anyway, so joining needs no token.
export function initSockets(server: GameServer): void {
  io = server;
  io.on("connection", (socket) => {
    socket.on("game:join", (gameId) => {
      const parsed = z.uuid().safeParse(gameId);
      if (parsed.success) socket.join(room(parsed.data));
    });
  });
}

export function emitToGame<E extends keyof ServerToClientEvents>(
  gameId: string,
  event: E,
  ...args: Parameters<ServerToClientEvents[E]>
): void {
  io?.to(room(gameId)).emit(event, ...args);
}
