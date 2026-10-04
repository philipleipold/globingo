import type { Server } from "socket.io";
import { z } from "zod";
import type {
  ClientToServerEvents,
  ServerToClientEvents,
} from "../types/events.js";
import { connectPlayer, disconnectPlayer } from "../services/presence-service.js";

type GameServer = Server<ClientToServerEvents, ServerToClientEvents>;

let io: GameServer | undefined;

function room(gameId: string): string {
  return `game:${gameId}`;
}

const joinArgs = z.object({ gameId: z.uuid(), playerToken: z.uuid().nullish() });

// Rooms only receive what GET /api/games/:id shows anyway, so joining needs no token.
// With a valid token the connection also counts the player as connected.
export function initSockets(server: GameServer): void {
  io = server;
  io.on("connection", (socket) => {
    let presence: { gameId: string; playerId: string } | undefined;
    const leave = () => {
      if (presence) disconnectPlayer(presence.gameId, presence.playerId, socket.id);
      presence = undefined;
    };

    const track = async (gameId: string, playerToken: string) => {
      leave();
      try {
        const playerId = await connectPlayer(gameId, playerToken, socket.id);
        if (playerId) presence = { gameId, playerId };
      } catch (error) {
        console.error("Could not track the connection", error);
      }
      // Closed while the token was checked.
      if (socket.disconnected) leave();
    };

    // Acknowledged once the room is joined, so the client can reload what it missed.
    socket.on("game:join", async (gameId, playerToken, joined) => {
      const parsed = joinArgs.safeParse({ gameId, playerToken });
      if (!parsed.success) return;
      socket.join(room(parsed.data.gameId));
      if (parsed.data.playerToken && presence?.gameId !== parsed.data.gameId) {
        await track(parsed.data.gameId, parsed.data.playerToken);
      }
      if (typeof joined === "function") joined();
    });
    socket.on("disconnect", leave);
  });
}

export function emitToGame<E extends keyof ServerToClientEvents>(
  gameId: string,
  event: E,
  ...args: Parameters<ServerToClientEvents[E]>
): void {
  io?.to(room(gameId)).emit(event, ...args);
}
