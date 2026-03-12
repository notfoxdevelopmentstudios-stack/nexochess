"use client";

import "chessground/assets/chessground.css";

import { useEffect, useMemo, useRef } from "react";
import { Chessground } from "chessground";
import type { Api } from "chessground/api";
import type { Config } from "chessground/config";
import type { Color, Key } from "chessground/types";
import { Chess } from "chess.js";

type Props = {
  chess: Chess;
  orientation: Color;
  canMove: boolean;
  onUserMove: (from: Key, to: Key, promotion?: string) => void;
};

export function Chessboard({ chess, orientation, canMove, onUserMove }: Props) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const apiRef = useRef<Api | null>(null);

  const fen = chess.fen();
  const turn = chess.turn();

  const movableColor = useMemo<Color | null>(() => {
    if (!canMove) return null;
    return turn === "w" ? "white" : "black";
  }, [canMove, turn]);

  const lastMove = useMemo<[Key, Key] | undefined>(() => {
    const hist = chess.history({ verbose: true }) as Array<{ from: Key; to: Key }>;
    const last = hist.at(-1);
    return last ? [last.from, last.to] : undefined;
  }, [fen, chess]);

  useEffect(() => {
    if (!rootRef.current) return;

    const config: Config = {
      fen,
      orientation,
      coordinates: true,
      highlight: { lastMove: true, check: true },
      lastMove,
      movable: {
        color: movableColor ?? undefined,
        free: false,
        dests: movableColor ? computeDests(chess) : undefined,
        showDests: true,
        events: {
          after: (from, to) => {
            const move = chess.moves({ verbose: true }).find((m) => m.from === from && m.to === to);
            onUserMove(from, to, move?.promotion);
          },
        },
      },
      premovable: {
        enabled: true,
        showDests: true,
      },
      animation: { enabled: true, duration: 180 },
    };

    apiRef.current = Chessground(rootRef.current, config);
    return () => {
      apiRef.current?.destroy?.();
      apiRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    apiRef.current?.set({
      fen,
      orientation,
      lastMove,
      movable: {
        color: movableColor ?? undefined,
        dests: movableColor ? computeDests(chess) : undefined,
      },
    });
  }, [fen, orientation, chess, movableColor, lastMove]);

  return (
    <div className="w-full">
      <div
        ref={rootRef}
        className="aspect-square w-full rounded-3xl border border-border bg-background shadow-[0_20px_40px_-22px_rgba(0,0,0,0.18)] dark:shadow-[0_20px_40px_-22px_rgba(0,0,0,0.55)]"
      />
    </div>
  );
}

function computeDests(chess: Chess): Map<Key, Key[]> {
  const dests = new Map<Key, Key[]>();
  const moves = chess.moves({ verbose: true }) as Array<{
    from: Key;
    to: Key;
  }>;
  for (const m of moves) {
    const list = dests.get(m.from) ?? [];
    list.push(m.to);
    dests.set(m.from, list);
  }
  return dests;
}

