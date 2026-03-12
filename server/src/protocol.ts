import { z } from "zod";

export const ClientHelloSchema = z.object({
  type: z.literal("hello"),
  username: z.string().min(2).max(18),
});

export const ClientCreateRoomSchema = z.object({
  type: z.literal("createRoom"),
});

export const ClientJoinRoomSchema = z.object({
  type: z.literal("joinRoom"),
  roomId: z.string().min(4).max(12),
});

export const ClientJoinByUsernameSchema = z.object({
  type: z.literal("joinByUsername"),
  username: z.string().min(2).max(18),
});

export const ClientMoveSchema = z.object({
  type: z.literal("move"),
  roomId: z.string().min(4).max(12),
  from: z.string().length(2),
  to: z.string().length(2),
  promotion: z.string().optional(),
});

export const ClientResignSchema = z.object({
  type: z.literal("resign"),
  roomId: z.string().min(4).max(12),
});

export const ClientSyncSchema = z.object({
  type: z.literal("sync"),
  roomId: z.string().min(4).max(12),
});

export const ClientMessageSchema = z.discriminatedUnion("type", [
  ClientHelloSchema,
  ClientCreateRoomSchema,
  ClientJoinRoomSchema,
  ClientJoinByUsernameSchema,
  ClientMoveSchema,
  ClientResignSchema,
  ClientSyncSchema,
]);

export type ClientMessage = z.infer<typeof ClientMessageSchema>;

export type ServerMessage =
  | { type: "error"; message: string }
  | { type: "helloAck"; userId: string }
  | { type: "roomCreated"; roomId: string; color: "w" | "b"; fen: string }
  | { type: "roomJoined"; roomId: string; color: "w" | "b"; fen: string; opponent?: string }
  | { type: "roomReady"; roomId: string; fen: string; opponent: string }
  | { type: "state"; roomId: string; fen: string; turn: "w" | "b" }
  | { type: "resigned"; roomId: string; winner: "w" | "b" }
  | { type: "opponentLeft"; roomId: string };

