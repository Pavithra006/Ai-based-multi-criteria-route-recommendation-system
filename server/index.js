const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.API_PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/smartroute';

// ── Middleware ──────────────────────────────────────────────
app.use(cors({
  origin: [
    'http://localhost:3000',
    'http://localhost:5173',
    process.env.APP_URL,
  ].filter(Boolean),
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(express.json({ limit: '10mb' }));

// ── MongoDB Connection ──────────────────────────────────────
async function connectDB() {
  try {
    await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log(`✅  MongoDB connected: ${mongoose.connection.host}`);
  } catch (err) {
    console.error('❌  MongoDB connection failed:', err.message);
    console.error('   Make sure MongoDB is running and MONGODB_URI is set in .env');
    process.exit(1);
  }
}

// ── Routes ──────────────────────────────────────────────────
const usersRouter = require('./routes/users');
const routesRouter = require('./routes/routes');

app.use('/api/users', usersRouter);
app.use('/api/routes', routesRouter);

// Health check
app.get('/api/health', async (_req, res) => {
  const dbState = mongoose.connection.readyState;
  const stateMap = { 0: 'disconnected', 1: 'connected', 2: 'connecting', 3: 'disconnecting' };
  res.json({
    status: dbState === 1 ? 'ok' : 'degraded',
    db: stateMap[dbState] ?? 'unknown',
    timestamp: new Date().toISOString(),
  });
});

// ── Start ────────────────────────────────────────────────────
connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`🚀  SmartRoute API running on http://localhost:${PORT}`);
    console.log(`📦  Health check: http://localhost:${PORT}/api/health`);
  });
});
