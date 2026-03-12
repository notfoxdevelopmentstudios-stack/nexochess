"use client";

import { useMemo, useReducer } from "react";
import { Chess } from "chess.js";
import type { Color, Key } from "chessground/types";
import { Chessboard } from "@/components/board/Chessboard";
import { getResult } from "@/lib/chess/game";

type Mode = "local";

type State = {
  mode: Mode;
  chess: Chess;
  orientation: Color;
  status: string;
  pgn: string;
  canMove: boolean;
};

type Action =
  | { type: "move"; from: Key; to: Key; promotion?: string }
  | { type: "setOrientation"; orientation: Color }
  | { type: "reset" };

function initState(): State {
  const chess = new Chess();
  return {
    mode: "local",
    chess,
    orientation: "white",
    status: "White to move",
    pgn: chess.pgn(),
    canMove: true,
  };
}

function reducer(state: State, action: Action): State {
  if (action.type === "reset") return initState();

  if (action.type === "setOrientation") {
    return { ...state, orientation: action.orientation };
  }

  if (action.type === "move") {
    const chess = new Chess(state.chess.fen());
    const move = chess.move({
      from: action.from,
      to: action.to,
      promotion: action.promotion ?? "q",
    });
    if (!move) return state;

    const result = getResult(chess);
    const status =
      result.kind === "in_progress"
        ? `${chess.turn() === "w" ? "White" : "Black"} to move${
            chess.isCheck() ? " · Check" : ""
          }`
        : result.kind === "checkmate"
          ? `Checkmate · ${result.winner === "w" ? "White" : "Black"} wins`
          : result.kind === "stalemate"
            ? "Stalemate"
            : "Draw";

    const canMove = result.kind === "in_progress";
    return { ...state, chess, status, pgn: chess.pgn(), canMove };
  }

  return state;
}

export function GameShell() {
  const [state, dispatch] = useReducer(reducer, undefined, initState);

  const sideLabel = useMemo(() => {
    return state.chess.turn() === "w" ? "White" : "Black";
  }, [state.chess]);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,520px)_minmax(0,1fr)] lg:gap-10">
      <div className="space-y-4">
        <Chessboard
          chess={state.chess}
          orientation={state.orientation}
          canMove={state.canMove}
          onUserMove={(from, to, promotion) =>
            dispatch({ type: "move", from, to, promotion })
          }
        />
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-surface px-4 py-3">
          <div className="text-sm font-medium tracking-tight">{state.status}</div>
          <div className="text-xs text-muted">
            Turn: <span className="text-foreground">{sideLabel}</span>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <div className="rounded-3xl border border-border bg-surface p-6">
          <div className="text-sm font-medium tracking-tight">Controls</div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              className="h-10 rounded-full border border-border bg-background px-4 text-sm font-medium transition hover:bg-black/[0.03] active:translate-y-px dark:hover:bg-white/[0.05]"
              onClick={() => dispatch({ type: "reset" })}
            >
              New game
            </button>
            <button
              type="button"
              className="h-10 rounded-full border border-border bg-background px-4 text-sm font-medium transition hover:bg-black/[0.03] active:translate-y-px dark:hover:bg-white/[0.05]"
              onClick={() =>
                dispatch({
                  type: "setOrientation",
                  orientation: state.orientation === "white" ? "black" : "white",
                })
              }
            >
              Flip board
            </button>
          </div>
        </div>

        <div className="rounded-3xl border border-border bg-surface p-6">
          <div className="text-sm font-medium tracking-tight">PGN</div>
          <pre className="mt-3 max-h-[240px] overflow-auto whitespace-pre-wrap rounded-2xl border border-border bg-background p-4 text-xs leading-relaxed text-muted">
            {state.pgn || "No moves yet."}
          </pre>
        </div>
      </div>
    </div>
  );
}

