import { Chess } from "chess.js";
import type { GameResult, Side } from "./types";

export function getTurn(chess: Chess): Side {
  return chess.turn();
}

export function getResult(chess: Chess): GameResult {
  if (chess.isCheckmate()) {
    const winner: Side = chess.turn() === "w" ? "b" : "w";
    return { kind: "checkmate", winner };
  }
  if (chess.isStalemate()) return { kind: "stalemate" };
  if (chess.isDraw()) return { kind: "draw" };
  return { kind: "in_progress" };
}

export function safeLoadFen(fen: string): Chess {
  const c = new Chess();
  c.load(fen);
  return c;
}

