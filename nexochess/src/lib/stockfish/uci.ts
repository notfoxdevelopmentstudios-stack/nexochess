import type { StockfishEngine } from "./engine";
import type { StockfishOptions } from "./types";

type Waiter = {
  test: (line: string) => boolean;
  resolve: (line: string) => void;
  reject: (err: Error) => void;
  timeoutId: number;
};

export function wireUciListener(
  engine: StockfishEngine,
) {
  let waiters: Waiter[] = [];

  const unsubscribe = engine.onLine((line) => {
    const current = waiters;
    waiters = [];
    for (const w of current) {
      if (w.test(line)) {
        clearTimeout(w.timeoutId);
        w.resolve(line);
      } else {
        waiters.push(w);
      }
    }
  });

  function waitFor(
    test: (line: string) => boolean,
    timeoutMs = 5000,
  ): Promise<string> {
    return new Promise((resolve, reject) => {
      const timeoutId = window.setTimeout(() => {
        waiters = waiters.filter((w) => w.timeoutId !== timeoutId);
        reject(new Error("Stockfish timeout"));
      }, timeoutMs);
      waiters.push({ test, resolve, reject, timeoutId });
    });
  }

  async function init(options?: StockfishOptions) {
    engine.post("uci");
    await waitFor((l) => l === "uciok", 8000);
    engine.post("isready");
    await waitFor((l) => l === "readyok", 8000);

    const limit = options?.limitStrength ?? true;
    const elo = options?.elo ?? 1800;
    engine.post(`setoption name UCI_LimitStrength value ${limit ? "true" : "false"}`);
    engine.post(`setoption name UCI_Elo value ${elo}`);
    engine.post("isready");
    await waitFor((l) => l === "readyok", 8000);
  }

  async function bestMove(fen: string, moveTimeMs: number): Promise<string> {
    engine.post(`position fen ${fen}`);
    engine.post(`go movetime ${Math.max(50, Math.floor(moveTimeMs))}`);
    const line = await waitFor((l) => l.startsWith("bestmove "), 15000);
    const parts = line.split(/\s+/);
    return parts[1] ?? "";
  }

  function dispose() {
    unsubscribe();
  }

  return { init, bestMove, dispose };
}

