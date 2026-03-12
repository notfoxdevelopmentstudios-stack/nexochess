"use client";

import { useEffect, useMemo, useReducer, useState } from "react";
import { Chess } from "chess.js";
import type { Color, Key } from "chessground/types";
import { Chessboard } from "@/components/board/Chessboard";
import { getResult, safeLoadFen } from "@/lib/chess/game";
import { OnlineClient } from "@/lib/online/client";
import type { ServerMessage } from "@/lib/online/protocol";

const WS_URL = process.env.NEXT_PUBLIC_NEXOCHESS_WS_URL ?? "ws://localhost:8787";

type State = {
  chess: Chess;
  orientation: Color;
  status: string;
  canMove: boolean;
  roomStatus: "waiting" | "ready" | "ended";
  opponent?: string;
  color?: "w" | "b";
};

type Action =
  | { type: "setStateFromFen"; fen: string; turn: "w" | "b" }
  | { type: "setMeta"; color?: "w" | "b"; opponent?: string }
  | { type: "setRoomStatus"; roomStatus: State["roomStatus"] }
  | { type: "ended"; status: string }
  | { type: "localMove"; from: Key; to: Key; promotion?: string };

function initState(): State {
  const chess = new Chess();
  return {
    chess,
    orientation: "white",
    status: "Waiting for opponent",
    canMove: false,
    roomStatus: "waiting",
  };
}

function reducer(state: State, action: Action): State {
  if (action.type === "setMeta") {
    const orientation: Color =
      (action.color ?? state.color) === "b" ? "black" : "white";
    return { ...state, ...action, orientation };
  }

  if (action.type === "setRoomStatus") return { ...state, roomStatus: action.roomStatus };

  if (action.type === "setStateFromFen") {
    const chess = safeLoadFen(action.fen);
    const result = getResult(chess);
    const status =
      result.kind === "in_progress"
        ? `${action.turn === "w" ? "White" : "Black"} to move${chess.isCheck() ? " · Check" : ""}`
        : result.kind === "checkmate"
          ? `Checkmate · ${result.winner === "w" ? "White" : "Black"} wins`
          : result.kind === "stalemate"
            ? "Stalemate"
            : "Draw";
    const canMove =
      result.kind === "in_progress" &&
      state.color != null &&
      chess.turn() === state.color;
    return { ...state, chess, status, canMove };
  }

  if (action.type === "localMove") {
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
    const canMove =
      result.kind === "in_progress" &&
      state.color != null &&
      chess.turn() === state.color;
    return { ...state, chess, status, canMove };
  }

  if (action.type === "ended") {
    return { ...state, status: action.status, canMove: false, roomStatus: "ended" };
  }

  return state;
}

export function OnlineGame({ roomId }: { roomId: string }) {
  const [state, dispatch] = useReducer(reducer, undefined, initState);
  const [conn, setConn] = useState<"connecting" | "open" | "closed">("connecting");
  const [error, setError] = useState<string | null>(null);

  const client = useMemo(() => new OnlineClient(WS_URL), []);

  useEffect(() => {
    client.connect();
    const offStatus = client.onStatus((s) => setConn(s));
    const offMsg = client.onMessage((m) => onServer(m));
    return () => {
      offStatus();
      offMsg();
      client.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [client]);

  useEffect(() => {
    if (conn !== "open") return;
    setError(null);
    client.send({ type: "sync", roomId });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conn, roomId]);

  function onServer(msg: ServerMessage) {
    if (msg.type === "error") {
      setError(msg.message);
      return;
    }
    if (msg.type === "roomCreated" && msg.roomId === roomId) {
      dispatch({ type: "setMeta", color: msg.color });
      dispatch({ type: "setRoomStatus", roomStatus: "waiting" });
      dispatch({ type: "setStateFromFen", fen: msg.fen, turn: msg.color });
      return;
    }
    if (msg.type === "roomJoined" && msg.roomId === roomId) {
      dispatch({ type: "setMeta", color: msg.color, opponent: msg.opponent });
      dispatch({ type: "setRoomStatus", roomStatus: "ready" });
      dispatch({ type: "setStateFromFen", fen: msg.fen, turn: "w" });
      return;
    }
    if (msg.type === "roomReady" && msg.roomId === roomId) {
      dispatch({ type: "setRoomStatus", roomStatus: "ready" });
      dispatch({ type: "setMeta", opponent: msg.opponent });
      dispatch({ type: "setStateFromFen", fen: msg.fen, turn: "w" });
      return;
    }
    if (msg.type === "state" && msg.roomId === roomId) {
      dispatch({ type: "setStateFromFen", fen: msg.fen, turn: msg.turn });
      return;
    }
    if (msg.type === "resigned" && msg.roomId === roomId) {
      dispatch({
        type: "ended",
        status: `Resigned · ${msg.winner === "w" ? "White" : "Black"} wins`,
      });
      return;
    }
    if (msg.type === "opponentLeft" && msg.roomId === roomId) {
      dispatch({ type: "setRoomStatus", roomStatus: "waiting" });
      dispatch({ type: "setMeta", opponent: undefined });
      setError("Opponent left. Waiting for a new join.");
    }
  }

  const canMove = state.canMove && state.roomStatus === "ready" && conn === "open";

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,520px)_minmax(0,1fr)] lg:gap-10">
      <div className="space-y-4">
        <Chessboard
          chess={state.chess}
          orientation={state.orientation}
          canMove={canMove}
          onUserMove={(from, to, promotion) => {
            dispatch({ type: "localMove", from, to, promotion });
            client.send({ type: "move", roomId, from, to, promotion });
          }}
        />

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-surface px-4 py-3">
          <div className="text-sm font-medium tracking-tight">{state.status}</div>
          <div className="text-xs text-muted">
            {conn === "open" ? "Connected" : conn === "connecting" ? "Connecting" : "Closed"}
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <div className="rounded-3xl border border-border bg-surface p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-medium tracking-tight">Room</div>
              <div className="mt-0.5 text-xs text-muted">
                Invite code: <span className="font-mono text-foreground">{roomId}</span>
              </div>
            </div>
            <div className="text-xs text-muted">
              {state.roomStatus === "ready" ? "In game" : state.roomStatus === "waiting" ? "Waiting" : "Ended"}
            </div>
          </div>

          <div className="mt-4 rounded-2xl border border-border bg-background p-4 text-sm">
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted">You</span>
              <span className="font-mono">{state.color ?? "?"}</span>
            </div>
            <div className="mt-2 flex items-center justify-between gap-3">
              <span className="text-muted">Opponent</span>
              <span className="truncate font-mono">{state.opponent ?? "—"}</span>
            </div>
          </div>

          {error ? (
            <div className="mt-4 rounded-2xl border border-border bg-background p-4 text-sm text-muted">
              {error}
            </div>
          ) : null}

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              className="h-10 rounded-full border border-border bg-background px-4 text-sm font-medium transition hover:bg-black/[0.03] active:translate-y-px dark:hover:bg-white/[0.05]"
              onClick={() => client.send({ type: "sync", roomId })}
            >
              Sync
            </button>
            <button
              type="button"
              className="h-10 rounded-full border border-border bg-background px-4 text-sm font-medium transition hover:bg-black/[0.03] active:translate-y-px dark:hover:bg-white/[0.05]"
              onClick={() => client.send({ type: "resign", roomId })}
            >
              Resign
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

