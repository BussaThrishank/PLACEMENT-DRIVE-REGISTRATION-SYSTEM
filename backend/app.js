const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const { env } = require('./config/env');
const sanitizeMiddleware = require('./middleware/sanitizeMiddleware');
const loggerMiddleware = require('./middleware/loggerMiddleware');
const { createRateLimiter } = require('./middleware/rateLimiter');
const { notFoundHandler, globalErrorHandler } = require('./middleware/errorMiddleware');

const healthRoutes = require('./routes/healthRoutes');
const authRoutes = require('./routes/authRoutes');
const driveRoutes = require('./routes/driveRoutes');
const registrationRoutes = require('./routes/registrationRoutes');
const analyticsRoutes = require('./routes/analyticsRoutes');
const auditRoutes = require('./routes/auditRoutes');

const app = express();

// Trust reverse proxy (Render / Nginx / Vercel proxy)
app.set('trust proxy', 1);
app.disable('x-powered-by');

// Security headers
app.use(helmet());

// Strict CORS configuration
const allowedOrigins = new Set(
  env.corsOrigins.map((origin) => origin.replace(/\/+$/, ''))
);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const normalized = origin.replace(/\/+$/, '');
      if (allowedOrigins.has(normalized) || allowedOrigins.has('*')) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked: Origin ${origin} is not allowed.`));
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
    maxAge: 86400,
  })
);

// General API rate limiting
app.use(
  '/api',
  createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 500,
    message: 'API rate limit exceeded. Please try again shortly.',
  })
);

// Body parsing and input sanitization
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));
app.use(sanitizeMiddleware);
app.use(loggerMiddleware);

// Root informative endpoint
app.get('/', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'Placement Drive Registration System API',
    health: '/api/health',
  });
});

// Modular API Routes
app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/drives', driveRoutes);
app.use('/api/registrations', registrationRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/audit', auditRoutes);

// 404 & Centralized Error Handling
app.use(notFoundHandler);
app.use(globalErrorHandler);

module.exports = app;
