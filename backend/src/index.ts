import { createServer } from "node:http";
import cors from "cors";
import express from "express";
import { Server } from "socket.io";
import { sql } from "./db/index.js";
import { errorHandler } from "./middleware/error-handler.js";
import { findingsRouter } from "./routes/findings.js";
import { gamesRouter } from "./routes/games.js";
import { playersRouter } from "./routes/players.js";
import { reviewRouter } from "./routes/review.js";

const port = Number(process.env.PORT ?? 4000);
const frontendUrl = process.env.FRONTEND_URL ?? "http://localhost:3000";

const app = express();
app.use(cors({ origin: frontendUrl }));
app.use(express.json());

app.get("/health", async (_req, res) => {
  try {
    await sql`select 1`;
    res.json({ ok: true, db: "up" });
  } catch {
    res.status(503).json({ ok: false, db: "down" });
  }
});

app.use("/api/games", gamesRouter);
app.use("/api/games/:gameId/players", playersRouter);
app.use("/api/games/:gameId/findings", findingsRouter);
app.use("/api/games/:gameId/review", reviewRouter);
app.use(errorHandler);

const httpServer = createServer(app);
const io = new Server(httpServer, { cors: { origin: frontendUrl } });

io.on("connection", (socket) => {
  console.log(`socket connected: ${socket.id}`);
});

httpServer.listen(port, () => {
  console.log(`backend listening on http://localhost:${port}`);
});
