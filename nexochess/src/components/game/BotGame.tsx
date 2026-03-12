"use client";

import { useEffect, useMemo, useReducer, useRef, useState } from "react";
import { Chess } from "chess.js";
import type { Color, Key } from "chessground/types";
import { Chessboard } from "@/components/board/Chessboard";
import { getResult } from "@/lib/chess/game";
import { createStockfishWorker } from "@/lib/stockfish/engine";
import { wireUciListener } from "@/lib/stockfish/uci";

type BotPreset = { label: string; elo: number; moveTimeMs: number };

const PRESETS: BotPreset[] = [
  { label: "Beginner", elo: 800, moveTimeMs: 200 },
  { label: "Intermediate", elo: 1400, moveTimeMs: 350 },
  { label: "Advanced", elo: 1800, moveTimeMs: 600 },
  { label: "Expert", elo: 2200, moveTimeMs: 900 },
  { label: "Stockfish 18", elo: 2850, moveTimeMs: 1200 },
];

type State = {
  chess: Chess;
  orientation: Color;
  status: string;
  pgn: string;
  canMove: boolean;
  thinking: boolean;
};

type Action =
  | { type: "reset" }
  | { type: "setOrientation"; orientation: Color }
  | { type: "playerMove"; from: Key; to: Key; promotion?: string }
  | { type: "setThinking"; thinking: boolean }
  | { type: "applyUci"; uci: string };

function initState(): State {
  const chess = new Chess();
  return {
    chess,
    orientation: "white",
    status: "White to move",
    pgn: chess.pgn(),
    canMove: true,
    thinking: false,
  };
}

function reducer(state: State, action: Action): State {
  if (action.type === "reset") return initState();
  if (action.type === "setOrientation") return { ...state, orientation: action.orientation };
  if (action.type === "setThinking") return { ...state, thinking: action.thinking };

  if (action.type === "playerMove") {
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
        ? `${chess.turn() === "w" ? "White" : "Black"} to move${chess.isCheck() ? " · Check" : ""}`
        : result.kind === "checkmate"
          ? `Checkmate · ${result.winner === "w" ? "White" : "Black"} wins`
          : result.kind === "stalemate"
            ? "Stalemate"
            : "Draw";

    const canMove = result.kind === "in_progress";
    return { ...state, chess, status, pgn: chess.pgn(), canMove };
  }

  if (action.type === "applyUci") {
    const chess = new Chess(state.chess.fen());
    const move = parseUciMove(action.uci);
    if (!move) return state;
    const applied = chess.move(move);
    if (!applied) return state;

    const result = getResult(chess);
    const status =
      result.kind === "in_progress"
        ? `${chess.turn() === "w" ? "White" : "Black"} to move${chess.isCheck() ? " · Check" : ""}`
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

export function BotGame() {
  const [presetIdx, setPresetIdx] = useState(2);
  const preset = PRESETS[presetIdx] ?? PRESETS[2];

  const [state, dispatch] = useReducer(reducer, undefined, initState);
  const engineRef = useRef<ReturnType<typeof createStockfishWorker> | null>(null);
  const uciRef = useRef<ReturnType<typeof wireUciListener> | null>(null);
  const [engineReady, setEngineReady] = useState(false);
  const [engineError, setEngineError] = useState<string | null>(null);

  const playerColor: Color = "white";
  const botColor: Color = "black";
  const sideLabel = useMemo(() => (state.chess.turn() === "w" ? "White" : "Black"), [state.chess]);

  useEffect(() => {
    let alive = true;
    const engine = createStockfishWorker();
    const uci = wireUciListener(engine);
    engineRef.current = engine;
    uciRef.current = uci;

    (async () => {
      try {
        setEngineError(null);
        setEngineReady(false);
        await uci.init({ elo: preset.elo, limitStrength: true });
        if (!alive) return;
        setEngineReady(true);
      } catch {
        if (!alive) return;
        setEngineError("Stockfish failed to initialize.");
        setEngineReady(false);
      }
    })();

    return () => {
      alive = false;
      uci.dispose();
      engine.terminate();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const uci = uciRef.current;
      if (!uci) return;
      try {
        setEngineError(null);
        setEngineReady(false);
        await uci.init({ elo: preset.elo, limitStrength: true });
        if (cancelled) return;
        setEngineReady(true);
      } catch {
        if (cancelled) return;
        setEngineError("Stockfish failed to set strength.");
        setEngineReady(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [preset.elo]);

  useEffect(() => {
    if (!engineReady) return;
    if (!state.canMove) return;
    if (state.thinking) return;

    const isBotsTurn =
      (state.chess.turn() === "w" && botColor === "white") ||
      (state.chess.turn() === "b" && botColor === "black");
    if (!isBotsTurn) return;

    let cancelled = false;
    dispatch({ type: "setThinking", thinking: true });

    (async () => {
      try {
        const uci = uciRef.current;
        if (!uci) return;
        const best = await uci.bestMove(state.chess.fen(), preset.moveTimeMs);
        if (cancelled) return;
        dispatch({ type: "applyUci", uci: best });
      } finally {
        if (!cancelled) dispatch({ type: "setThinking", thinking: false });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [engineReady, state.canMove, state.chess, state.thinking, preset.moveTimeMs, botColor]);

  const canPlayerMove =
    state.canMove &&
    !state.thinking &&
    ((state.chess.turn() === "w" && playerColor === "white") ||
      (state.chess.turn() === "b" && playerColor === "black"));

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,520px)_minmax(0,1fr)] lg:gap-10">
      <div className="space-y-4">
        <Chessboard
          chess={state.chess}
          orientation={state.orientation}
          canMove={canPlayerMove}
          onUserMove={(from, to, promotion) =>
            dispatch({ type: "playerMove", from, to, promotion })
          }
        />
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-surface px-4 py-3">
          <div className="text-sm font-medium tracking-tight">
            {state.thinking ? "Stockfish thinking" : state.status}
          </div>
          <div className="text-xs text-muted">
            Turn: <span className="text-foreground">{sideLabel}</span>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <div className="rounded-3xl border border-border bg-surface p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-medium tracking-tight">Bot</div>
              <div className="mt-0.5 text-xs text-muted">
                Strength is limited via UCI_Elo.
              </div>
            </div>
            <div className="text-xs font-mono text-muted">
              Elo {preset.elo}
            </div>
          </div>

          <div className="mt-4 grid gap-2">
            {PRESETS.map((p, idx) => (
              <button
                key={p.label}
                type="button"
                className={[
                  "flex items-center justify-between rounded-2xl border px-4 py-3 text-left transition active:translate-y-px",
                  idx === presetIdx
                    ? "border-transparent bg-foreground text-background"
                    : "border-border bg-background hover:bg-black/[0.03] dark:hover:bg-white/[0.05]",
                ].join(" ")}
                onClick={() => setPresetIdx(idx)}
              >
                <span className="text-sm font-medium tracking-tight">
                  {p.label}
                </span>
                <span
                  className={[
                    "text-xs font-mono",
                    idx === presetIdx ? "text-background/80" : "text-muted",
                  ].join(" ")}
                >
                  {p.elo}
                </span>
              </button>
            ))}
          </div>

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

          {!isStockfishAvailable() ? (
            <div className="mt-4 rounded-2xl border border-border bg-background p-4 text-sm text-muted">
              Stockfish assets not found. Ensure `public/stockfish.js` and
              `public/stockfish.wasm` exist.
            </div>
          ) : null}

          {engineError ? (
            <div className="mt-4 rounded-2xl border border-border bg-background p-4 text-sm text-muted">
              {engineError}
            </div>
          ) : null}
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

function parseUciMove(uci: string):
  | { from: string; to: string; promotion?: string }
  | null {
  if (!uci || uci.length < 4) return null;
  const from = uci.slice(0, 2);
  const to = uci.slice(2, 4);
  const promotion = uci.length >= 5 ? uci.slice(4, 5) : undefined;
  return { from, to, promotion };
}

function isStockfishAvailable(): boolean {
  return typeof window !== "undefined";
}

