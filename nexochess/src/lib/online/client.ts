"use client";

import { ServerMessageSchema, type ClientMessage, type ServerMessage } from "./protocol";

type Listener = (msg: ServerMessage) => void;
type StatusListener = (status: "connecting" | "open" | "closed") => void;

export class OnlineClient {
  private ws: WebSocket | null = null;
  private listeners = new Set<Listener>();
  private statusListeners = new Set<StatusListener>();

  constructor(private url: string) {}

  onMessage(cb: Listener) {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  onStatus(cb: StatusListener) {
    this.statusListeners.add(cb);
    return () => this.statusListeners.delete(cb);
  }

  connect() {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) return;
    this.emitStatus("connecting");
    const ws = new WebSocket(this.url);
    this.ws = ws;

    ws.addEventListener("open", () => this.emitStatus("open"));
    ws.addEventListener("close", () => this.emitStatus("closed"));
    ws.addEventListener("message", (evt) => {
      const raw = String(evt.data ?? "");
      let parsed: unknown;
      try {
        parsed = JSON.parse(raw);
      } catch {
        return;
      }
      const res = ServerMessageSchema.safeParse(parsed);
      if (!res.success) return;
      for (const l of this.listeners) l(res.data);
    });
  }

  close() {
    this.ws?.close();
  }

  send(msg: ClientMessage) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify(msg));
  }

  private emitStatus(s: "connecting" | "open" | "closed") {
    for (const cb of this.statusListeners) cb(s);
  }
}

