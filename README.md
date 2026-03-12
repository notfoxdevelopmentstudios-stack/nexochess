# NexoChess

Minimal chess web app with online play and Stockfish bots.

## Requirements
- Node.js 20+ (you have Node 24 installed)

## Run (two processes)

### 1) WebSocket server

```bash
cd server
npm install
npm run dev
```

Server default: `ws://localhost:8787`

### 2) Web app

```bash
cd nexochess
npm install
npm run dev
```

App default: `http://localhost:3000`

## Environment (optional)

Set the WebSocket URL for the web app:

`nexochess/.env.local`

```text
NEXT_PUBLIC_NEXOCHESS_WS_URL=ws://localhost:8787
```

## Notes
- Stockfish assets are served from `nexochess/public/stockfish.js` and `nexochess/public/stockfish.wasm`.
- UI text includes “powered by notfox development” per branding.

