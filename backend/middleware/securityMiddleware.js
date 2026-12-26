const crypto = require('crypto');
const ApiError = require('../utils/ApiError');

const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const CSRF_EXEMPT_PATHS = new Set([
  '/auth/login',
  '/auth/register',
  '/auth/logout',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/import/cron-sync',
]);

/**
 * Recursively strips MongoDB operators ($...) and prototype-pollution keys
 * from incoming request payloads to mitigate NoSQL injection & prototype pollution.
 */
const cleanObject = (obj) => {
  if (!obj || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) {
    for (let i = 0; i < obj.length; i += 1) {
      obj[i] = cleanObject(obj[i]);
    }
    return obj;
  }
  for (const key of Object.keys(obj)) {
    if (DANGEROUS_KEYS.has(key) || key.startsWith('$') || key.includes('.')) {
      delete obj[key];
      continue;
    }
    obj[key] = cleanObject(obj[key]);
  }
  return obj;
};

const sanitizeNoSql = (req, _res, next) => {
  if (req.body && typeof req.body === 'object') cleanObject(req.body);
  if (req.query && typeof req.query === 'object') cleanObject(req.query);
  if (req.params && typeof req.params === 'object') cleanObject(req.params);
  next();
};

/**
 * Returns the strict allowed CORS/CSRF origins configured in CLIENT_URL.
 */
const getAllowedOrigins = () =>
  (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);

/**
 * Enforces HTTPS for API traffic when NODE_ENV === 'production'.
 * Honors trusted reverse-proxy headers (app.set('trust proxy', 1)).
 */
const enforceHttpsInProduction = (req, _res, next) => {
  if (process.env.NODE_ENV !== 'production') return next();
  if (req.path === '/health' || req.originalUrl === '/api/health') return next();

  const forwardedProto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
  const isHttps = req.secure || forwardedProto === 'https';

  if (!isHttps) {
    return next(new ApiError(403, 'HTTPS is required in production.'));
  }
  next();
};

/**
 * Defense-in-depth CSRF protection for cookie-authenticated state-changing requests:
 * 1) Strict Origin / Referer allowlist check whenever either header is present.
 * 2) Double-submit CSRF cookie verification (`oh_csrf` cookie vs `X-CSRF-Token` header)
 *    for browser sessions sending Origin header.
 */
const CSRF_COOKIE_NAME = 'oh_csrf';

const getCsrfCookieOptions = () => {
  const isProduction = process.env.NODE_ENV === 'production';
  const secure = isProduction
    ? process.env.COOKIE_SECURE !== 'false'
    : process.env.COOKIE_SECURE === 'true';
  let sameSite = String(process.env.COOKIE_SAME_SITE || 'lax').toLowerCase();
  if (sameSite === 'none' && !secure) {
    sameSite = 'lax';
  }
  return {
    httpOnly: false, // Readable on same-origin; also returned in JSON for cross-origin SPA memory
    secure,
    sameSite,
    path: '/',
  };
};

const setCsrfCookie = (res) => {
  const token = crypto.randomBytes(24).toString('hex');
  res.cookie(CSRF_COOKIE_NAME, token, getCsrfCookieOptions());
  return token;
};

const clearCsrfCookie = (res) => {
  res.clearCookie(CSRF_COOKIE_NAME, getCsrfCookieOptions());
};

const safeEqual = (a, b) => {
  const bufA = Buffer.from(String(a || ''), 'utf8');
  const bufB = Buffer.from(String(b || ''), 'utf8');
  if (bufA.length === 0 || bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
};

const csrfGuard = (req, _res, next) => {
  if (!MUTATING_METHODS.has(req.method)) return next();

  const relPath = req.path || '';
  if (CSRF_EXEMPT_PATHS.has(relPath)) return next();

  const hasAuthCookie = Boolean(req.cookies && req.cookies.oh_token);
  if (!hasAuthCookie) return next();

  const allowedOrigins = getAllowedOrigins();
  const originHeader = req.headers.origin ? String(req.headers.origin).trim().replace(/\/+$/, '') : '';
  const refererHeader = req.headers.referer ? String(req.headers.referer).trim() : '';

  let requestOrigin = originHeader;
  if (!requestOrigin && refererHeader) {
    try {
      requestOrigin = new URL(refererHeader).origin;
    } catch {
      return next(new ApiError(403, 'Invalid Referer header.'));
    }
  }

  // Strict origin check whenever a browser origin/referer is supplied
  if (requestOrigin && !allowedOrigins.includes(requestOrigin)) {
    return next(new ApiError(403, 'Cross-site request blocked by CSRF origin policy.'));
  }

  // Double-submit token validation for browser requests carrying oh_csrf cookie
  const csrfCookie = req.cookies?.[CSRF_COOKIE_NAME];
  const csrfHeader = req.headers['x-csrf-token'];
  if (requestOrigin && csrfCookie && !safeEqual(csrfCookie, csrfHeader)) {
    return next(new ApiError(403, 'Invalid or missing CSRF token.'));
  }

  next();
};

/**
 * Constant-time authentication guard for external cron synchronization endpoint.
 * Never defaults to a public endpoint when SYNC_CRON_SECRET is unset.
 */
const verifyCronSecret = (req, _res, next) => {
  const configured = process.env.SYNC_CRON_SECRET;
  if (!configured || configured.length < 16) {
    return next(
      new ApiError(
        503,
        'Scheduled sync endpoint is disabled because SYNC_CRON_SECRET (min 16 chars) is not configured.'
      )
    );
  }

  const headerSecret = req.headers['x-sync-secret'];
  const authHeader = String(req.headers.authorization || '');
  const bearerSecret = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const provided = headerSecret || bearerSecret;

  if (!provided || !safeEqual(configured, provided)) {
    return next(new ApiError(401, 'Unauthorized cron synchronization request.'));
  }

  next();
};

module.exports = {
  CSRF_COOKIE_NAME,
  getAllowedOrigins,
  sanitizeNoSql,
  enforceHttpsInProduction,
  setCsrfCookie,
  clearCsrfCookie,
  csrfGuard,
  verifyCronSecret,
};
