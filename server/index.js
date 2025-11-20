
require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const { WebSocketServer } = require('ws');
const { Pool } = require('pg');

const PORT = process.env.PORT || 5000;
const ALLOW_ORIGIN = process.env.ALLOW_ORIGIN || 'http://localhost:3000';

const pool = new Pool({
  user: process.env.PGUSER || 'marketpulse',
  password: process.env.PGPASSWORD || 'marketpulse',
  database: process.env.PGDATABASE || 'marketpulse',
  host: process.env.PGHOST || 'localhost',
  port: process.env.PGPORT ? Number(process.env.PGPORT) : 5432,
});

const app = express();
const server = http.createServer(app);

app.use(express.json({ limit: '1mb' }));
app.use(cors({
  origin: ALLOW_ORIGIN,
  methods: ['GET','POST'],
}));

const wss = new WebSocketServer({ server });
const clients = new Set();

wss.on('connection', (ws) => {
  clients.add(ws);
  ws.on('close', () => {
    clients.delete(ws);
  });
});

async function initDb() {
  const createTableSQL = `
    CREATE TABLE IF NOT EXISTS ticks (
      id SERIAL PRIMARY KEY,
      symbol VARCHAR(16),
      price NUMERIC(12,4),
      ts TIMESTAMP NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS ticks_symbol_ts_idx
    ON ticks(symbol, ts DESC);
  `;
  await pool.query(createTableSQL);
  console.log("[DB] Ensured ticks table exists");
}

app.post('/api/tick', async (req, res) => {
  const { symbol, price, timestamp } = req.body || {};

  if (!symbol || typeof price !== 'number' || !timestamp) {
    return res.status(400).json({ error: 'invalid tick' });
  }

  try {
    await pool.query(
      `INSERT INTO ticks(symbol, price, ts)
       VALUES($1, $2, to_timestamp($3 / 1000.0))`,
      [symbol, price, timestamp]
    );

    const payload = JSON.stringify({ symbol, price, timestamp });
    for (const client of clients) {
      if (client.readyState === 1) {
        client.send(payload);
      }
    }

    return res.sendStatus(200);
  } catch (err) {
    console.error("[/api/tick] DB insert error:", err);
    return res.status(500).json({ error: 'db error' });
  }
});

app.get('/api/history/:symbol', async (req, res) => {
  const { symbol } = req.params;
  if (!symbol) {
    return res.status(400).json({ error: 'symbol required' });
  }

  try {
    const result = await pool.query(
      `SELECT EXTRACT(EPOCH FROM ts)*1000 AS timestamp_ms,
              price::float AS price
       FROM ticks
       WHERE symbol = $1
       ORDER BY ts DESC
       LIMIT 200`,
      [symbol.toUpperCase()]
    );

    const rows = result.rows.reverse();

    return res.json({
      symbol: symbol.toUpperCase(),
      points: rows.map(r => ({
        timestamp: Number(r.timestamp_ms),
        price: r.price,
      })),
    });
  } catch (err) {
    console.error("[/api/history] DB query error:", err);
    return res.status(500).json({ error: 'db error' });
  }
});

async function start() {
  await initDb();

  server.listen(PORT, () => {
    console.log(`[MarketPulse Server] Listening on http://localhost:${PORT}`);
    console.log(`WebSocket also available at ws://localhost:${PORT}`);
  });
}

start().catch(err => {
  console.error("Fatal startup error:", err);
  process.exit(1);
});
