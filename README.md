
# MarketPulse

MarketPulse is a real-time market data dashboard. It simulates a live market data feed in C++, streams that data
through a Node.js WebSocket/REST API, stores ticks in PostgreSQL, and visualizes live prices in a React + TypeScript UI.

## High-level Architecture

```text
[C++ Engine]  →  HTTP POST ticks  →  [Node.js Server]  →  WebSocket →  [React Frontend]
       |                                 |                     ↑
       ↓                                 ↓                     |
  [PostgreSQL]  ←──────── historical read (REST) ──────────────┘
```

- **backend/**: C++ engine that simulates ticks (like an exchange feed) and POSTs them to the Node server.
- **server/**: Node.js service that:
    - accepts ticks from the C++ engine,
    - stores them in PostgreSQL,
    - broadcasts them live over WebSocket to all dashboards,
    - serves recent history via REST (`/api/history/:symbol`).
- **frontend/**: React + TypeScript dashboard that:
    - opens a WebSocket to stream live ticks in real-time,
    - plots prices with a live-updating line chart,
    - can load historical data for context.

Latency goal: sub-50ms publish from tick ingest → on-screen update (local environment).  
Throughput goal: 1M+ ticks/day across symbols using lightweight insertion + broadcast.

## Quick Start

### 1. Start PostgreSQL

```bash
docker compose up -d db
```

### 2. Start Node.js server

```bash
cd server
cp .env.example .env
npm install
npm start
```

### 3. Build & run C++ engine

```bash
cd backend
mkdir build && cd build
cmake ..
make
./engine
```

### 4. Start frontend

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:3000 to view the dashboard.
