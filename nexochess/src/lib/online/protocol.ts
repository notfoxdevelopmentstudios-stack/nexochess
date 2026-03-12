import { z } from "zod";

export const ServerMessageSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("error"), message: z.string() }),
  z.object({ type: z.literal("helloAck"), userId: z.string() }),
  z.object({
    type: z.literal("roomCreated"),
    roomId: z.string(),
    color: z.enum(["w", "b"]),
    fen: z.string(),
  }),
  z.object({
    type: z.literal("roomJoined"),
    roomId: z.string(),
    color: z.enum(["w", "b"]),
    fen: z.string(),
    opponent: z.string().optional(),
  }),
  z.object({
    type: z.literal("roomReady"),
    roomId: z.string(),
    fen: z.string(),
    opponent: z.string(),
  }),
  z.object({
    type: z.literal("state"),
    roomId: z.string(),
    fen: z.string(),
    turn: z.enum(["w", "b"]),
  }),
  z.object({
    type: z.literal("resigned"),
    roomId: z.string(),
    winner: z.enum(["w", "b"]),
  }),
  z.object({ type: z.literal("opponentLeft"), roomId: z.string() }),
]);

export type ServerMessage = z.infer<typeof ServerMessageSchema>;

export type ClientMessage =
  | { type: "hello"; username: string }
  | { type: "createRoom" }
  | { type: "joinRoom"; roomId: string }
  | { type: "joinByUsername"; username: string }
  | { type: "move"; roomId: string; from: string; to: string; promotion?: string }
  | { type: "resign"; roomId: string }
  | { type: "sync"; roomId: string };

