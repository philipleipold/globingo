import { createServer } from "node:http";
import cors from "cors";
import express from "express";
import { Server } from "socket.io";

const port = Number(process.env.PORT ?? 4000);
const frontendUrl = process.env.FRONTEND_URL ?? "http://localhost:3000";

const app = express();
app.use(cors({ origin: frontendUrl }));
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

const httpServer = createServer(app);
const io = new Server(httpServer, { cors: { origin: frontendUrl } });

io.on("connection", (socket) => {
  console.log(`socket connected: ${socket.id}`);
});

httpServer.listen(port, () => {
  console.log(`backend listening on http://localhost:${port}`);
});
