export type Side = "w" | "b";

export type GameResult =
  | { kind: "in_progress" }
  | { kind: "checkmate"; winner: Side }
  | { kind: "stalemate" }
  | { kind: "draw" }
  | { kind: "resigned"; winner: Side };

