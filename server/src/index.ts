import { WebSocketServer } from "ws";
import { Chess } from "chess.js";
import { z } from "zod";
import { ClientMessageSchema, type ServerMessage } from "./protocol";
import { createRoom, createUserId, getOpponent, pickSeat, type Client, type Room } from "./rooms";

const PORT = Number(process.env.PORT ?? 8787);

const rooms = new Map<string, Room>();
const userBySocket = new WeakMap<WebSocket, Client>();
const roomByUserId = new Map<string, string>();

// short-lived mapping: username -> roomId (for “join by username”)
const usernameDirectory = new Map<string, { roomId: string; expiresAt: number }>();

const wss = new WebSocketServer({ port: PORT });
wss.on("error", (err) => {
  const e = err as NodeJS.ErrnoException;
  if (e.code === "EADDRINUSE") {
    // eslint-disable-next-line no-console
    console.error(
      `[nexochess-server] Port ${PORT} is already in use. Stop the other server or run with a different port (PowerShell: $env:PORT=8788; npm run dev).`,
    );
    process.exit(1);
  }
  // eslint-disable-next-line no-console
  console.error("[nexochess-server] WebSocket server error:", err);
  process.exit(1);
});

function send(ws: WebSocket, msg: ServerMessage) {
  ws.send(JSON.stringify(msg));
}

function normalizeUsername(name: string) {
  return name.trim().toLowerCase();
}

function roomState(room: Room) {
  return { fen: room.chess.fen(), turn: room.chess.turn() as "w" | "b" };
}

function broadcastRoom(room: Room, msg: ServerMessage) {
  if (room.white) send(room.white.ws, msg);
  if (room.black) send(room.black.ws, msg);
}

function cleanupUsernameDirectory() {
  const now = Date.now();
  for (const [k, v] of usernameDirectory.entries()) {
    if (v.expiresAt <= now) usernameDirectory.delete(k);
  }
}

wss.on("connection", (ws) => {
  ws.on("message", (raw) => {
    cleanupUsernameDirectory();

    let parsed: unknown;
    try {
      parsed = JSON.parse(String(raw));
    } catch {
      send(ws, { type: "error", message: "Invalid JSON." });
      return;
    }

    const result = ClientMessageSchema.safeParse(parsed);
    if (!result.success) {
      send(ws, { type: "error", message: "Invalid message shape." });
      return;
    }

    const msg = result.data;

    if (msg.type === "hello") {
      const client: Client = {
        ws,
        userId: createUserId(),
        username: msg.username.trim(),
      };
      userBySocket.set(ws, client);
      send(ws, { type: "helloAck", userId: client.userId });
      return;
    }

    const client = userBySocket.get(ws);
    if (!client) {
      send(ws, { type: "error", message: "Send hello first." });
      return;
    }

    if (msg.type === "createRoom") {
      const room = createRoom();
      const seat = pickSeat(room);
      if (!seat) {
        send(ws, { type: "error", message: "Room seat allocation failed." });
        return;
      }
      if (seat === "w") room.white = client;
      else room.black = client;

      rooms.set(room.id, room);
      roomByUserId.set(client.userId, room.id);
      usernameDirectory.set(normalizeUsername(client.username), {
        roomId: room.id,
        expiresAt: Date.now() + 1000 * 60 * 10,
      });

      send(ws, { type: "roomCreated", roomId: room.id, color: seat, fen: room.chess.fen() });
      return;
    }

    if (msg.type === "joinByUsername") {
      const entry = usernameDirectory.get(normalizeUsername(msg.username));
      if (!entry || entry.expiresAt <= Date.now()) {
        send(ws, { type: "error", message: "User is not hosting a room." });
        return;
      }
      handleJoinRoom(ws, client, entry.roomId);
      return;
    }

    if (msg.type === "joinRoom") {
      handleJoinRoom(ws, client, msg.roomId);
      return;
    }

    if (msg.type === "sync") {
      const room = rooms.get(msg.roomId);
      if (!room) {
        send(ws, { type: "error", message: "Room not found." });
        return;
      }
      send(ws, { type: "state", roomId: room.id, ...roomState(room) });
      return;
    }

    if (msg.type === "move") {
      const room = rooms.get(msg.roomId);
      if (!room) {
        send(ws, { type: "error", message: "Room not found." });
        return;
      }

      const seat = room.white?.userId === client.userId ? "w" : room.black?.userId === client.userId ? "b" : null;
      if (!seat) {
        send(ws, { type: "error", message: "Not a room participant." });
        return;
      }
      if (room.chess.turn() !== seat) {
        send(ws, { type: "error", message: "Not your turn." });
        return;
      }

      const next = new Chess(room.chess.fen());
      const applied = next.move({
        from: msg.from,
        to: msg.to,
        promotion: msg.promotion ?? "q",
      });
      if (!applied) {
        send(ws, { type: "error", message: "Illegal move." });
        return;
      }
      room.chess = next;
      broadcastRoom(room, { type: "state", roomId: room.id, ...roomState(room) });
      return;
    }

    if (msg.type === "resign") {
      const room = rooms.get(msg.roomId);
      if (!room) {
        send(ws, { type: "error", message: "Room not found." });
        return;
      }
      const seat = room.white?.userId === client.userId ? "w" : room.black?.userId === client.userId ? "b" : null;
      if (!seat) {
        send(ws, { type: "error", message: "Not a room participant." });
        return;
      }
      const winner = seat === "w" ? "b" : "w";
      broadcastRoom(room, { type: "resigned", roomId: room.id, winner });
      rooms.delete(room.id);
      return;
    }
  });

  ws.on("close", () => {
    const client = userBySocket.get(ws);
    if (!client) return;
    const roomId = roomByUserId.get(client.userId);
    if (!roomId) return;
    const room = rooms.get(roomId);
    if (!room) return;

    if (room.white?.userId === client.userId) room.white = undefined;
    if (room.black?.userId === client.userId) room.black = undefined;

    broadcastRoom(room, { type: "opponentLeft", roomId });

    if (!room.white && !room.black) rooms.delete(roomId);
    roomByUserId.delete(client.userId);
  });
});

function handleJoinRoom(ws: WebSocket, client: Client, roomId: string) {
  const room = rooms.get(roomId);
  if (!room) {
    send(ws, { type: "error", message: "Room not found." });
    return;
  }
  const seat = pickSeat(room);
  if (!seat) {
    send(ws, { type: "error", message: "Room is full." });
    return;
  }
  if (seat === "w") room.white = client;
  else room.black = client;

  roomByUserId.set(client.userId, room.id);

  const opponent = getOpponent(room, client.userId);
  send(ws, {
    type: "roomJoined",
    roomId: room.id,
    color: seat,
    fen: room.chess.fen(),
    opponent: opponent?.username,
  });

  if (room.white && room.black) {
    broadcastRoom(room, {
      type: "roomReady",
      roomId: room.id,
      fen: room.chess.fen(),
      opponent: client.username,
    });
  }
}

// eslint-disable-next-line no-console
console.log(`[nexochess-server] ws listening on :${PORT}`);

