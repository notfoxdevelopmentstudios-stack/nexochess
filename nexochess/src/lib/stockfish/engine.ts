export type StockfishEngine = {
  post: (cmd: string) => void;
  terminate: () => void;
  onLine: (cb: (line: string) => void) => () => void;
};

export function createStockfishWorker(): StockfishEngine {
  // `public/stockfish.js` is a worker bundle that loads `public/stockfish.wasm`.
  const worker = new Worker("/stockfish.js");

  return {
    post: (cmd) => worker.postMessage(cmd),
    terminate: () => worker.terminate(),
    onLine: (cb) => {
      const handler = (evt: MessageEvent) => {
        const text = String(evt.data ?? "").trim();
        if (!text) return;
        cb(text);
      };
      worker.addEventListener("message", handler);
      return () => worker.removeEventListener("message", handler);
    },
  };
}

