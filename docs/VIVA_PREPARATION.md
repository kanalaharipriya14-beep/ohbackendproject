# OpportunityHub — Viva Preparation Guide (80 Q&A)

> Simple, natural answers grounded in the actual OpportunityHub backend files.

---

## A. Core Node.js, Express & REST API (Modules 1–3)

1. **What is Node.js?** A JavaScript runtime built on Chrome's V8 engine that lets us run JavaScript on the server to handle HTTP requests, files, and databases.
2. **What is Express.js?** A lightweight Node.js framework that simplifies routing, middleware, JSON parsing, and error handling (`backend/app.js`).
3. **Why did you separate `server.js` and `app.js`?** `app.js` configures Express, middleware, and routes; `server.js` loads `.env`, connects MongoDB Atlas, starts the sync scheduler, and listens on `PORT`.
4. **What is an API?** An Application Programming Interface — a structured contract allowing the React frontend (or Postman) to request and send data to our backend.
5. **What is a REST API?** An API style using resource-based URLs (like `/api/opportunities`) and HTTP methods (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`) with JSON responses.
6. **What is the difference between `PUT` and `PATCH`?** `PUT` replaces/updates a full resource (e.g., `PUT /api/opportunities/:id`); `PATCH` updates a specific field or status (e.g., `PATCH /api/applications/:id/status`).
7. **What is `app.use()`?** An Express method that registers middleware or mounts a router on a base path (e.g., `app.use('/api/opportunities', opportunityRoutes)`).
8. **What is `express.Router()`?** A mini Express router used to group related endpoints cleanly in separate files inside `backend/routes/`.
9. **What is `express.json()`?** Built-in middleware that parses incoming JSON request bodies into `req.body` (limited to `1mb` in `app.js`).
10. **What is `req.body`?** Contains data sent by the client in `POST`, `PUT`, or `PATCH` request bodies (e.g., login email and password).
11. **What is `req.params`?** Contains dynamic path segments from the URL (e.g., `id` in `/api/opportunities/:id`).
12. **What is `req.query`?** Contains key-value query strings after `?` (e.g., `?search=react&page=1&limit=9`).
13. **What is CommonJS?** Node's default module system using `require()` to import and `module.exports` to export files across `backend/`.
14. **What is `async/await`?** Syntax for writing asynchronous code (like MongoDB queries and API calls) in a clean top-to-bottom style using Promises.
15. **Why do you use `try/catch` in controllers?** To catch unexpected errors (network failures, invalid casts, DB errors) and forward them cleanly via `next(error)` to centralized error handling instead of crashing the server.
16. **What does `200`, `201`, `400`, `401`, `403`, `404`, `409`, `422`, and `500` mean?** `200` OK, `201` Created, `400` Bad Request, `401` Unauthenticated, `403` Forbidden (no permission), `404` Not Found, `409` Conflict/Duplicate, `422` Validation Error, `500` Internal Server Error.
17. **What is `nodemon`?** A dev tool (`npm run dev` in `backend/package.json`) that restarts Node automatically whenever `.js` files change. Note: it does not reload `.env` changes.
18. **What is `path.resolve()` / `path.join()` and `__dirname`?** `__dirname` is the current file's folder; `path.resolve(__dirname, '.env')` builds OS-safe file paths on Windows and Linux.
19. **Why is there no SQLite in OpportunityHub?** Module 2 teaches SQLite for relational basics, while OpportunityHub uses MongoDB Atlas exclusively as covered in Modules 8–10.
20. **How do you test your APIs?** Using Postman with `docs/OpportunityHub.postman_collection.json` and automated Node `fetch()` regression checks.

---

## B. Authentication, JWT & Passwords (Module 4)

21. **What is authentication?** Proving *who* a user is (done via email + password login and JWT verification in `authMiddleware.js`).
22. **What is authorization?** Checking *what* an authenticated user is allowed to do (done via `authorizeRoles` and `requireVerifiedOrganizer` in `roleMiddleware.js`).
23. **Why do you hash passwords?** So even if someone reads the database, they cannot see users' real passwords.
24. **What is `bcryptjs`?** A password-hashing library that adds a random salt and slows down brute-force attacks. We hash passwords with cost factor `12` inside `backend/models/User.js` (`pre('save')`).
25. **How do you verify a password on login?** `existingUser.matchPassword(password)` calls `bcrypt.compare(enteredPassword, this.password)` inside `backend/controllers/authController.js`.
26. **Why does `User.findOne({ email }).select('+password')` include `.select('+password')`?** Because `User.js` sets `select: false` on `password` so normal queries never accidentally leak password hashes.
27. **What is JWT?** JSON Web Token — a signed token containing a small payload (`id`, `role`) used to keep users logged in statelessly.
28. **What is `jwt.sign()`?** Creates and signs a JWT using `process.env.JWT_SECRET` and an expiry (`backend/utils/generateToken.js`).
29. **What is `jwt.verify()`?** Checks that a JWT's signature is valid and it hasn't expired (`backend/middleware/authMiddleware.js`).
30. **Why store JWT in an `HttpOnly` cookie instead of `localStorage`?** Browser JavaScript cannot read an `HttpOnly` cookie, which protects login tokens from XSS theft.
31. **What is the difference between `Authorization: Bearer <token>` and cookie-based JWT?** Bearer tokens are attached manually in an HTTP header (common in API testing / mobile apps); cookies are stored and sent automatically by browsers with `withCredentials: true`.
32. **Why is public Admin registration blocked?** So nobody can register themselves as an administrator (`role === 'admin'` returns HTTP `403` in `authController.js`). Admin accounts are created only by `backend/scripts/seedAdmin.js`.
33. **How does Forgot Password work safely?** `forgotPassword()` creates a 32-byte random token, stores only its SHA-256 hash in MongoDB with a 15-minute expiry, emails the link via Resend/SMTP, and never exposes reset tokens in production responses.
34. **Why does Forgot Password return the same message for non-existent emails?** To prevent attackers from guessing which email addresses are registered (account enumeration protection).
35. **How do you make password reset tokens single-use?** Once `resetPassword()` succeeds, it sets `resetPasswordToken` and `resetPasswordExpire` to `undefined` and saves the user, so reusing the token returns HTTP `400`.
36. **Why are environment variables (`.env`) used?** To keep `MONGO_URI`, `JWT_SECRET`, `ADMIN_PASSWORD`, and API keys out of source code and Git.

---

## C. Middleware & Error Handling (Module 5)

37. **What is middleware?** A function `(req, res, next)` that runs between receiving a request and sending a response.
38. **What does `next()` do?** Passes control to the next middleware or controller in the route chain. Calling `next(error)` jumps straight to `errorHandler`.
39. **How does a request travel on a protected route?** Request → Helmet/CORS/RateLimit/Body/NoSQL/CSRF → `protect` (`authenticateToken`) → `authorizeRoles` → `requireVerifiedOrganizer` → Validation → Controller → MongoDB → Response.
40. **Why do you attach `req.user` in `authMiddleware.js`?** So downstream middleware and controllers know the current authenticated user without re-verifying the JWT.
41. **What is a higher-order middleware function?** A function that returns a middleware function — e.g., `authorizeRoles(allowedRoles)` returns `(req, res, next) => ...` (`backend/middleware/roleMiddleware.js`).
42. **What does `allowedRoles.includes(req.user.role)` do?** Checks whether the logged-in user's role string exists inside the permitted roles array (`['admin']`, `['organizer', 'admin']`).
43. **Why does `requireVerifiedOrganizer` query MongoDB instead of trusting the JWT?** Because if an admin approves or suspends a recruiter, their old JWT would still hold stale status. Reading MongoDB ensures changes take effect immediately.
44. **What does `errorMiddleware.js` do?** Centralizes error formatting, maps Mongoose `CastError` (400), duplicate key `11000` (409), `ValidationError` (422), and JWT errors (401), and hides stack traces in production.
45. **What does `notFoundMiddleware.js` do?** Catches any request matching no route and forwards a clean `404` JSON error.
46. **What is `ApiError`?** A small `Error` subclass in `backend/utils/ApiError.js` carrying an HTTP `statusCode`.

---

## D. File Handling & Streams (Modules 6 & 7)

47. **How are resume and certificate uploads handled?** Using `multer` (`backend/middleware/uploadMiddleware.js`) with unique random filenames, allowed extensions/MIME types, size limits (`5 MB` docs, `2 MB` images), and metadata saved in MongoDB (`Document` model).
48. **Why do you check file magic bytes?** Extensions can be faked (e.g., renaming a `.txt` script to `.pdf`). Checking the first bytes (`%PDF`, PNG, JPEG, WEBP, DOCX/ZIP) blocks spoofed files.
49. **Why did you block `.svg` logo uploads?** SVG files can contain embedded `<script>` tags, which cause stored XSS if opened inline.
50. **How do you protect resume downloads?** `downloadDocument()` checks whether the requester owns the file, is an admin, or is a verified organizer whose opportunity that student applied to, and blocks path traversal (`resolveSafePath`).
51. **What is a stream in Node.js?** A way to read/write large data piece-by-piece (`chunks`) instead of loading everything into memory at once.
52. **Where does OpportunityHub use streams?** Admin CSV exports (`backend/utils/csvExporter.js` and `adminController.js`) and CSV template downloads.
53. **Which stream types are demonstrated in `csvExporter.js`?** Readable (Mongoose `.cursor()`), Transform (`CsvTransformStream`), Duplex (`ByteCounterDuplex` using `Buffer`), and Writable (Express `res`), connected with `.pipe()`.
54. **Why do you escape CSV cells starting with `=`, `+`, `-`, `@`?** To prevent CSV formula injection when admins open exported files in Excel or Google Sheets.
55. **Why use `csv-parse` and `exceljs` instead of manual `.split(',')` or `xlsx`?** Manual splitting breaks on quoted commas/newlines. `xlsx` (SheetJS) had known high-severity advisories, so we replaced it with `csv-parse` + in-memory `exceljs`.

---

## E. MongoDB, Mongoose & MVC (Modules 8 & 9)

56. **What is MVC architecture?** Separation of concerns into Models (schemas/DB), Views (React frontend), and Controllers (API logic).
57. **What is the difference between `MongoClient` and `Mongoose`?** `MongoClient` is the low-level native MongoDB driver with no built-in schemas. `Mongoose` is an ODM adding schemas, validation, hooks, and `populate()`. OpportunityHub uses Mongoose.
58. **What is a schema?** A blueprint defining document fields, types, defaults, validation rules, and indexes (e.g., `opportunitySchema` in `backend/models/Opportunity.js`).
59. **What is a model?** A compiled Mongoose class created from a schema (`mongoose.model('User', userSchema)`) used to query/save a MongoDB collection.
60. **What is CRUD?** Create (`create`/`save`), Read (`find`/`findOne`/`findById`), Update (`findOneAndUpdate`/`save`), Delete (`deleteOne`/`findOneAndDelete`).
61. **Difference between `find()`, `findOne()`, and `findById()`?** `find()` returns an array of matching docs; `findOne()` returns the first matching doc or `null`; `findById(id)` finds by MongoDB `_id`.
62. **What does `{ new: true }` mean in `findOneAndUpdate()`?** Return the *updated* document instead of the old one before the update.
63. **What is `populate()`?** Mongoose's way to replace an `ObjectId` reference (like `category` or `createdBy`) with fields from the referenced document.
64. **What is `$regex` and why escape special characters?** `$regex` matches partial text case-insensitively (`$options: 'i'`). `escapeRegex()` prevents users from injecting broken or slow regex patterns.
65. **Why does `buildOpportunityFilter()` push conditions into `$and`?** So separate `$or` filters (search text, `reviewStatus`, active non-expired deadline) never overwrite each other in the same filter object.
66. **What are `$gte` and `$lte`?** MongoDB comparison operators for "greater than or equal to" and "less than or equal to" (used for deadlines/ranges).
67. **What is pagination and how do `skip` and `limit` work?** Splitting large results into pages: `skip = (page - 1) * limit` skips earlier pages and `limit` caps how many items are returned.
68. **What is a Mongoose compound unique index?** An index spanning two fields (e.g., `{ student: 1, opportunity: 1 }` in `Application.js`) preventing duplicate applications even under simultaneous requests.
69. **How does MongoDB Atlas store your data?** As JSON-like BSON documents inside collections hosted on a managed cloud cluster (`opportunityhub`).

---

## F. Project-Specific Security & External Integration (Module 10+)

70. **Why is recruiter approval required?** So unverified accounts or spam organizations cannot publish fake opportunities to students.
71. **How do you prevent a recruiter from editing another recruiter's opportunity?** Controllers compare `String(opportunity.createdBy) === String(req.user._id)` and return HTTP `403` unless the user is an `admin`.
72. **How do you prevent students from accessing admin APIs?** Every admin route uses `protect` + `authorize('admin')`, returning `403` to students and organizers.
73. **How do you prevent recruiters from approving their own accounts?** `updateProfile` only copies allowed org profile fields (ignoring `verificationStatus`/`isVerified`), and the approval endpoint is admin-only.
74. **How does external opportunity integration work?** `externalSyncService.js` fetches real listings from **Remotive** and **Arbeitnow** (and **Adzuna India** once keys are added), deduplicates them, and stores them as `Pending Review` until an Admin approves them.
75. **Can students apply internally to external opportunities?** No — `applyForOpportunity` blocks external listings (`400`). Students open the official URL and track progress separately in `ExternalApplication`.
76. **How does the recommendation score work?** `recommendationService.js` computes a deterministic score from matching skills (60 pts), career interest/category match (20 pts), degree/branch/year match (15 pts), and active deadline (5 pts) — no random numbers or paid AI APIs.
77. **What is SSRF and how do you prevent it?** Server-Side Request Forgery tricks a backend into fetching internal services. `urlSecurity.js` validates DNS-resolved IPs against loopback/private/cloud-metadata ranges on every redirect hop.
78. **What is CSRF and how do you prevent it?** Cross-Site Request Forgery abuses browser cookies from a malicious site. `csrfGuard` checks both the `Origin` allowlist and a double-submit `X-CSRF-Token` header matching `oh_csrf`.
79. **How is the external cron sync endpoint protected?** `POST /api/import/cron-sync` checks `X-Sync-Secret` (or Bearer secret) against `SYNC_CRON_SECRET` using constant-time `crypto.timingSafeEqual`, and returns `503` if unset.
80. **Which concepts in OpportunityHub are outside the BDF syllabus, and why are they needed?** `helmet`, `cors`, `express-rate-limit`, `cookie-parser`, CSRF/NoSQL/SSRF guards, `multer`, `csv-parse`, `exceljs`, `nodemailer`, `node-cron`, and MongoDB aggregations — all documented honestly in `docs/ADDITIONAL_CONCEPTS.md` because real-world production security and integrations require them.
