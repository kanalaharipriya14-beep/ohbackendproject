const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { COOKIE_NAME } = require('../utils/generateToken');

/**
 * Authentication middleware (Modules 4, 5 & 10).
 * Verifies the JWT stored in the HttpOnly cookie and loads the latest user from MongoDB.
 */
const protect = async (req, _res, next) => {
  try {
    // 1. Read JWT from the HttpOnly cookie sent by the browser or Postman cookie jar
    const token = req.cookies ? req.cookies[COOKIE_NAME] : null;

    if (!token) {
      return next(new ApiError(401, 'Authentication required. Please log in to continue.'));
    }

    // 2. Verify token signature and expiry using the secret from .env
    let decodedPayload;
    try {
      decodedPayload = jwt.verify(token, process.env.JWT_SECRET);
    } catch (jwtError) {
      if (jwtError.name === 'TokenExpiredError') {
        return next(new ApiError(401, 'Your session has expired. Please log in again.'));
      }
      return next(new ApiError(401, 'Invalid authentication token.'));
    }

    // 3. Load the current user record from MongoDB so role/status changes take effect immediately
    const currentUser = await User.findById(decodedPayload.id);
    if (!currentUser) {
      return next(new ApiError(401, 'Account associated with this session no longer exists.'));
    }

    // Allow suspended organizers to read their own status/notifications,
    // while requireVerifiedOrganizer blocks posting/applicant routes with HTTP 403.
    if (!currentUser.isActive && currentUser.role !== 'organizer') {
      return next(new ApiError(403, 'Your account has been suspended. Please contact an administrator.'));
    }

    // 4. Attach authenticated user to req.user for downstream middleware and controllers
    req.user = currentUser;
    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Optional auth helper — attaches req.user when a valid cookie is present
 * without blocking public requests.
 */
const optionalAuth = async (req, _res, next) => {
  try {
    const token = req.cookies ? req.cookies[COOKIE_NAME] : null;
    if (token) {
      const decodedPayload = jwt.verify(token, process.env.JWT_SECRET);
      const currentUser = await User.findById(decodedPayload.id);
      if (currentUser && currentUser.isActive) {
        req.user = currentUser;
      }
    }
  } catch {
    // Ignore invalid/expired optional tokens on public discovery routes
  }
  next();
};

// Export syllabus-friendly alias `authenticateToken` alongside existing `protect`
module.exports = {
  protect,
  authenticateToken: protect,
  optionalAuth,
};
