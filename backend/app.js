const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const opportunityRoutes = require('./routes/opportunityRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const applicationRoutes = require('./routes/applicationRoutes');
const documentRoutes = require('./routes/documentRoutes');
const savedOpportunityRoutes = require('./routes/savedOpportunityRoutes');
const adminRoutes = require('./routes/adminRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const importRoutes = require('./routes/importRoutes');
const submissionRoutes = require('./routes/submissionRoutes');
const externalApplicationRoutes = require('./routes/externalApplicationRoutes');

const notFound = require('./middleware/notFoundMiddleware');
const errorHandler = require('./middleware/errorMiddleware');
const ApiError = require('./utils/ApiError');
const {
  getAllowedOrigins,
  sanitizeNoSql,
  enforceHttpsInProduction,
  csrfGuard,
} = require('./middleware/securityMiddleware');

const app = express();
const isProd = process.env.NODE_ENV === 'production';

// Trust proxy when deployed behind a reverse proxy (Render/Railway/Nginx)
app.set('trust proxy', 1);

// Enforce HTTPS in production
app.use(enforceHttpsInProduction);

// Security headers
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    hsts: isProd ? { maxAge: 31536000, includeSubDomains: true, preload: true } : false,
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'none'"],
        frameAncestors: ["'none'"],
      },
    },
  })
);

// CORS configuration supporting HttpOnly cookies
const allowedOrigins = getAllowedOrigins();

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (Postman, curl, server-to-server)
      if (!origin || allowedOrigins.includes(origin.replace(/\/+$/, ''))) {
        return callback(null, true);
      }
      return callback(new ApiError(403, `CORS policy blocked origin: ${origin}`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token', 'X-Sync-Secret'],
  })
);

// Prevent caching of authenticated / private API responses
app.use('/api', (_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  next();
});

// General API rate limit
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests from this IP. Please slow down and try again later.',
    data: null,
  },
});
app.use('/api', apiLimiter);

// Body & cookie parsing (tightened to 1 MB; file uploads use Multer limits)
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(cookieParser());

// Strip NoSQL operator keys ($) and prototype pollution keys
app.use(sanitizeNoSql);

// CSRF origin + double-submit token guard on cookie-authenticated mutations
app.use('/api', csrfGuard);

// Health check
app.get('/api/health', (_req, res) => {
  const mongoose = require('mongoose');
  const dbStates = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  res.status(200).json({
    success: true,
    message: 'OpportunityHub API is running.',
    data: {
      status: 'ok',
      environment: process.env.NODE_ENV || 'development',
      database: dbStates[mongoose.connection.readyState] || 'unknown',
      timestamp: new Date().toISOString(),
    },
  });
});

// REST API routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/opportunities', opportunityRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/saved', savedOpportunityRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/import', importRoutes);
app.use('/api/submissions', submissionRoutes);
app.use('/api/external-applications', externalApplicationRoutes);

// 404 & centralized error handling
app.use(notFound);
app.use(errorHandler);

module.exports = app;
