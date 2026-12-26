const jwt = require('jsonwebtoken');

const COOKIE_NAME = 'oh_token';

const generateToken = (userId, role) => {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret === 'your_long_random_secret') {
    throw new Error('JWT_SECRET is missing or still set to the placeholder value.');
  }
  if (process.env.NODE_ENV === 'production' && secret.length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters long in production.');
  }
  return jwt.sign({ id: userId, role }, secret, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

const parseDurationMs = (expiresIn = '7d') => {
  const match = String(expiresIn).match(/^(\d+)([smhd])$/i);
  if (!match) return 7 * 24 * 60 * 60 * 1000;
  const value = parseInt(match[1], 10);
  const unit = match[2].toLowerCase();
  const multipliers = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };
  return value * multipliers[unit];
};

const getCookieSecurityOptions = () => {
  const isProduction = process.env.NODE_ENV === 'production';
  // Always enforce Secure cookies in production unless explicitly overridden for local testing
  const cookieSecure = isProduction
    ? process.env.COOKIE_SECURE !== 'false'
    : process.env.COOKIE_SECURE === 'true';

  if (isProduction && !cookieSecure) {
    console.warn('[SECURITY WARNING] COOKIE_SECURE is false in production. Enable HTTPS and set COOKIE_SECURE=true.');
  }

  let sameSite = String(process.env.COOKIE_SAME_SITE || 'lax').toLowerCase();
  if (sameSite === 'none' && !cookieSecure) {
    sameSite = 'lax';
  }

  return {
    httpOnly: true,
    secure: cookieSecure,
    sameSite,
    path: '/',
  };
};

const setAuthCookie = (res, token, rememberMe = true) => {
  const options = getCookieSecurityOptions();
  if (rememberMe) {
    options.maxAge = parseDurationMs(process.env.JWT_EXPIRES_IN || '7d');
  }
  res.cookie(COOKIE_NAME, token, options);
};

const clearAuthCookie = (res) => {
  res.clearCookie(COOKIE_NAME, getCookieSecurityOptions());
};

module.exports = {
  COOKIE_NAME,
  generateToken,
  setAuthCookie,
  clearAuthCookie,
};
