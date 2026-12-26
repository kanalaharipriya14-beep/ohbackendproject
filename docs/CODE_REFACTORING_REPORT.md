# OpportunityHub — Before & After Code Refactoring Report

All refactoring preserved **100% of existing API URLs, response formats (`{ success, message, data }`), security protections, and MongoDB Atlas records**. No secrets or private credentials appear in this report.

---

## 1. `backend/middleware/authMiddleware.js`
**Related Module:** Modules 4, 5 & 10

### Previous Code
```javascript
const asyncHandler = require('../utils/asyncHandler');
const protect = asyncHandler(async (req, _res, next) => {
  const token = req.cookies ? req.cookies[COOKIE_NAME] : null;
  if (!token) {
    throw new ApiError(401, 'Authentication required. Please log in to continue.');
  }
  // ...
  req.user = user;
  next();
});
module.exports = { protect, optionalAuth };
```

### Simplified Code
```javascript
const protect = async (req, _res, next) => {
  try {
    const token = req.cookies ? req.cookies[COOKIE_NAME] : null;
    if (!token) {
      return next(new ApiError(401, 'Authentication required. Please log in to continue.'));
    }
    // ... verify JWT and load current user from MongoDB
    req.user = currentUser;
    next();
  } catch (error) {
    next(error);
  }
};
module.exports = { protect, authenticateToken: protect, optionalAuth };
```

### Reason, Functionality & Security
- Replaces the hidden `asyncHandler` wrapper with explicit `try/catch` and `return next(...)` matching Modules 5 & 10.
- Exports the syllabus name `authenticateToken` as an alias for `protect` so existing routes keep working untouched.
- **Security preserved:** HttpOnly cookie JWT verification, expiry handling, fresh MongoDB user lookup, and account suspension check.

---

## 2. `backend/middleware/roleMiddleware.js`
**Related Module:** Modules 5 & 10

### Previous Code
```javascript
const authorize = (...allowedRoles) => (req, _res, next) => {
  if (!req.user) {
    return next(new ApiError(401, 'Authentication required.'));
  }
  if (!allowedRoles.includes(req.user.role)) {
    return next(new ApiError(403, `Forbidden: ${req.user.role} accounts do not have permission...`));
  }
  next();
};
```

### Simplified Code
```javascript
const authorizeRoles = (allowedRoles) => (req, _res, next) => {
  if (!req.user) {
    return next(new ApiError(401, 'Authentication required.'));
  }
  if (!allowedRoles.includes(req.user.role)) {
    return next(new ApiError(403, `Forbidden: ${req.user.role} accounts do not have permission...`));
  }
  next();
};

const authorize = (...allowedRoles) => authorizeRoles(allowedRoles);
```

### Reason, Functionality & Security
- Matches the exact higher-order function `authorizeRoles(allowedRoles)` using `allowedRoles.includes()` taught in Module 10.
- `requireVerifiedOrganizer` now uses explicit `try/catch` instead of `asyncHandler`.
- **Security preserved:** Always re-fetches `isVerified`, `verificationStatus`, and `isActive` from MongoDB before allowing recruiter actions.

---

## 3. `backend/controllers/authController.js`
**Related Module:** Modules 4, 9 & 10

### Previous Code
- Wrapped every handler in `asyncHandler(...)`.
- Used generic variable names (`existing`, `user`, `isMatch`).
- Forgot to call `setCsrfCookie(res)` inside `register`.

### Simplified Code
- Uses explicit `async (req, res, next) => { try { ... } catch (error) { return next(error); } }` across `register`, `login`, `logout`, `getMe`, `forgotPassword`, and `resetPassword`.
- Uses clear variable names (`existingUser`, `newUser`, `isPasswordValid`, `currentUser`).
- Added `setCsrfCookie(res)` right after `setAuthCookie(res, token, true)` in `register` so newly registered browser users immediately receive their paired CSRF cookie.
- **Security preserved:** Public admin registration blocked (`403`), bcryptjs hashing (12 rounds), HttpOnly cookie JWT, anti-enumeration on password reset, 15-min single-use SHA-256 reset tokens, Resend/SMTP delivery, production preview disabled.

---

## 4. `backend/controllers/opportunityController.js`, `applicationController.js`, `categoryController.js`, `savedOpportunityController.js`, `notificationController.js`
**Related Module:** Modules 3, 9 & 10

### Previous Code
- All handlers wrapped with `asyncHandler(async (req, res) => { ... throw new ApiError(...); })`.
- Short variable names (`opp`, `cat`, `dt`, `r`).

### Simplified Code
- Standard explicit `try { ... } catch (error) { return next(error); }` in every function.
- Clearer variable names (`opportunity`, `categoryDoc`, `deadlineDate`, `existingBookmark`, `applicationDoc`, `updateResult`).
- Added concise step comments (`// 1. Extract and clamp pagination values`, `// 2. Build safe MongoDB filter`, `// 3. Query paginated documents`).
- **Functionality & Security preserved:** Ownership checks, external opportunity read/review gating, native apply blocked on external listings, duplicate prevention, regex escaping, and exact response JSON shape.

---

## 5. `backend/server.js`, `backend/config/db.js`, `backend/services/opportunityService.js`
**Related Module:** Modules 1, 8 & 9

- Added concise explanatory comments explaining `.env` loading order, `strictQuery`, graceful shutdown, and why `andConditions` prevents multiple `$or` filters from overwriting each other.
- Renamed `conn` → `connection` and `uri` → `mongoUri` in `config/db.js`.

---

## 6. Note on Files Intentionally Retained Without Structural Simplification
- `backend/controllers/adminController.js` and `backend/controllers/userController.js` retain MongoDB aggregation pipelines for real dashboard charts (replacing them with `find()` + JavaScript loops would degrade scalability and memory usage).
- `backend/utils/csvExporter.js` retains `CsvTransformStream` and `ByteCounterDuplex` because they directly demonstrate Module 7 streams and prevent memory spikes on large exports.
- `backend/middleware/securityMiddleware.js`, `backend/middleware/uploadMiddleware.js`, `backend/utils/urlSecurity.js`, `backend/services/externalSyncService.js`, and `backend/services/emailService.js` retain their security hardening intact.
