require('dotenv').config();
const dns = require('dns');
try { dns.setDefaultResultOrder('ipv4first'); } catch {}
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const farmRoutes = require('./routes/farmRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const cropPlannerRoutes = require('./routes/cropPlannerRoutes');
const stressTestRoutes = require('./routes/stressTestRoutes');
const landPlannerRoutes = require('./routes/landPlannerRoutes');
const decisionRoutes = require('./routes/decisionRoutes');
const cropTrackerRoutes = require('./routes/cropTrackerRoutes');
const chatRoutes = require('./routes/chatRoutes');
const ttsRoutes = require('./routes/ttsRoutes');
const voiceRoutes = require('./routes/voiceRoutes');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

const app = express();
app.set('trust proxy', 1);
// ─── Security & CORS ──────────────────────────────────────────────────────────
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

const allowedOrigins = [
  process.env.FRONTEND_URL || 'http://localhost:5173',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
];

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    callback(new Error(`CORS blocked: ${origin}`));
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Accept', 'X-Session-Id'],
  exposedHeaders: ['X-Detected-Language'],
  credentials: false,
}));

// ─── Rate Limiting ────────────────────────────────────────────────────────────
app.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests. Please try again later.' },
}));

const chatLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 40,
  message: { success: false, message: 'Chat rate limit exceeded. Wait a moment.' },
});

const ttsLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  message: { success: false, message: 'TTS rate limit exceeded.' },
});

// ─── Body Parsing ─────────────────────────────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ─── Health Check ─────────────────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  const mongoose = require('mongoose');
  res.json({
    success: true,
    status: 'ok',
    service: 'PantaPariksha AI Backend',
    version: '1.1.0',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    features: {
      geminiAI: !!process.env.GEMINI_API_KEY,
      googleTTS: true,
      serverTTS: true,
      googleSTT: !!(process.env.GOOGLE_STT_API_KEY || process.env.GOOGLE_APPLICATION_CREDENTIALS),
    },
    timestamp: new Date().toISOString(),
  });
});

// ─── API Routes ───────────────────────────────────────────────────────────────
app.use('/api/farm', farmRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/crop-planner', cropPlannerRoutes);
app.use('/api/stress-test', stressTestRoutes);
app.use('/api/land-planner', landPlannerRoutes);
app.use('/api/decisions', decisionRoutes);
app.use('/api/crop-tracker', cropTrackerRoutes);
app.use('/api/chat', chatLimiter, chatRoutes);
app.use('/api/tts', ttsLimiter, ttsRoutes);
app.use('/api/voice', ttsLimiter, voiceRoutes);

// ─── Error Handling ───────────────────────────────────────────────────────────
app.use(notFound);
app.use(errorHandler);

module.exports = app;
