"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { OnlineClient } from "@/lib/online/client";
import type { ServerMessage } from "@/lib/online/protocol";

const WS_URL = process.env.NEXT_PUBLIC_NEXOCHESS_WS_URL ?? "ws://localhost:8787";

export function OnlineLobby() {
  const [username, setUsername] = useState("");
  const [roomId, setRoomId] = useState("");
  const [joinUsername, setJoinUsername] = useState("");
  const [status, setStatus] = useState<"connecting" | "open" | "closed">("connecting");
  const [error, setError] = useState<string | null>(null);
  const [createdRoom, setCreatedRoom] = useState<string | null>(null);

  const client = useMemo(() => new OnlineClient(WS_URL), []);

  useEffect(() => {
    client.connect();
    const offStatus = client.onStatus((s) => setStatus(s));
    const offMsg = client.onMessage((msg) => handleServer(msg));
    return () => {
      offStatus();
      offMsg();
      client.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [client]);

  function handleServer(msg: ServerMessage) {
    if (msg.type === "error") {
      setError(msg.message);
      return;
    }
    if (msg.type === "roomCreated") {
      setError(null);
      setCreatedRoom(msg.roomId);
      return;
    }
    if (msg.type === "roomJoined") {
      setError(null);
      setCreatedRoom(null);
      return;
    }
  }

  const canHello = username.trim().length >= 2 && status === "open";

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="rounded-3xl border border-border bg-surface p-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-medium tracking-tight">Identity</div>
            <div className="mt-0.5 text-xs text-muted">
              Username is used for join-by-username.
            </div>
          </div>
          <div className="text-xs text-muted">
            {status === "open" ? "Connected" : status === "connecting" ? "Connecting" : "Closed"}
          </div>
        </div>

        <label className="mt-4 block text-xs text-muted">Username</label>
        <input
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          className="mt-2 h-11 w-full rounded-2xl border border-border bg-background px-4 text-sm outline-none focus:ring-2 focus:ring-[color-mix(in_oklab,var(--accent)_35%,transparent)]"
          placeholder="nexoplayer"
        />

        <button
          type="button"
          disabled={!canHello}
          onClick={() => {
            setError(null);
            client.send({ type: "hello", username: username.trim() });
          }}
          className="mt-3 inline-flex h-11 w-full items-center justify-center rounded-2xl bg-foreground text-sm font-medium text-background transition disabled:opacity-50 active:translate-y-px"
        >
          Confirm
        </button>

        {error ? (
          <div className="mt-4 rounded-2xl border border-border bg-background p-4 text-sm text-muted">
            {error}
          </div>
        ) : null}
      </div>

      <div className="rounded-3xl border border-border bg-surface p-6">
        <div className="text-sm font-medium tracking-tight">Host</div>
        <div className="mt-0.5 text-xs text-muted">
          Creates a room and reserves your username for join-by-username for 10 minutes.
        </div>

        <button
          type="button"
          disabled={status !== "open"}
          onClick={() => {
            setError(null);
            setCreatedRoom(null);
            client.send({ type: "createRoom" });
          }}
          className="mt-4 inline-flex h-11 w-full items-center justify-center rounded-2xl border border-border bg-background text-sm font-medium transition disabled:opacity-50 hover:bg-black/[0.03] active:translate-y-px dark:hover:bg-white/[0.05]"
        >
          Create room
        </button>

        {createdRoom ? (
          <div className="mt-4 rounded-2xl border border-border bg-background p-4">
            <div className="text-xs text-muted">Invite code</div>
            <div className="mt-1 font-mono text-sm">{createdRoom}</div>
            <div className="mt-3">
              <Link
                className="inline-flex h-10 w-full items-center justify-center rounded-2xl bg-foreground text-sm font-medium text-background transition active:translate-y-px"
                href={`/play/online/${createdRoom}`}
              >
                Open room
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-4 rounded-2xl border border-dashed border-border bg-background p-4 text-sm text-muted">
            No room created yet.
          </div>
        )}
      </div>

      <div className="rounded-3xl border border-border bg-surface p-6">
        <div className="text-sm font-medium tracking-tight">Join</div>
        <div className="mt-0.5 text-xs text-muted">
          Join by invite code or by the host username.
        </div>

        <label className="mt-4 block text-xs text-muted">Invite code</label>
        <input
          value={roomId}
          onChange={(e) => setRoomId(e.target.value.toUpperCase())}
          className="mt-2 h-11 w-full rounded-2xl border border-border bg-background px-4 font-mono text-sm outline-none focus:ring-2 focus:ring-[color-mix(in_oklab,var(--accent)_35%,transparent)]"
          placeholder="ABC123"
        />
        <button
          type="button"
          disabled={status !== "open" || roomId.trim().length < 4}
          onClick={() => {
            setError(null);
            client.send({ type: "joinRoom", roomId: roomId.trim().toUpperCase() });
          }}
          className="mt-3 inline-flex h-11 w-full items-center justify-center rounded-2xl border border-border bg-background text-sm font-medium transition disabled:opacity-50 hover:bg-black/[0.03] active:translate-y-px dark:hover:bg-white/[0.05]"
        >
          Join by code
        </button>

        <div className="mt-4 border-t border-border pt-4">
          <label className="block text-xs text-muted">Host username</label>
          <input
            value={joinUsername}
            onChange={(e) => setJoinUsername(e.target.value)}
            className="mt-2 h-11 w-full rounded-2xl border border-border bg-background px-4 text-sm outline-none focus:ring-2 focus:ring-[color-mix(in_oklab,var(--accent)_35%,transparent)]"
            placeholder="host"
          />
          <button
            type="button"
            disabled={status !== "open" || joinUsername.trim().length < 2}
            onClick={() => {
              setError(null);
              client.send({ type: "joinByUsername", username: joinUsername.trim() });
            }}
            className="mt-3 inline-flex h-11 w-full items-center justify-center rounded-2xl border border-border bg-background text-sm font-medium transition disabled:opacity-50 hover:bg-black/[0.03] active:translate-y-px dark:hover:bg-white/[0.05]"
          >
            Join by username
          </button>
        </div>
      </div>
    </div>
  );
}

