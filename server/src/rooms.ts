import { Chess } from "chess.js";
import type WebSocket from "ws";

export type Side = "w" | "b";

export type Client = {
  ws: WebSocket;
  userId: string;
  username: string;
};

export type Room = {
  id: string;
  createdAt: number;
  chess: Chess;
  white?: Client;
  black?: Client;
};

export function createRoomId(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 6; i++) out += alphabet[Math.floor(Math.random() * alphabet.length)];
  return out;
}

export function createUserId(): string {
  const alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
  let out = "";
  for (let i = 0; i < 10; i++) out += alphabet[Math.floor(Math.random() * alphabet.length)];
  return out;
}

export function createRoom(): Room {
  return { id: createRoomId(), createdAt: Date.now(), chess: new Chess() };
}

export function pickSeat(room: Room): Side | null {
  if (!room.white) return "w";
  if (!room.black) return "b";
  return null;
}

export function getOpponent(room: Room, userId: string): Client | undefined {
  if (room.white?.userId === userId) return room.black;
  if (room.black?.userId === userId) return room.white;
  return undefined;
}

