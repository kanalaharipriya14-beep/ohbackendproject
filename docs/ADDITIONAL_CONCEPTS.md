# OpportunityHub — Additional Libraries & Concepts Report

> This document honestly distinguishes libraries and techniques that are **outside the core BDF classroom readings** so you can answer faculty questions transparently during viva evaluation.

## 1. Essential Security Extensions

| Concept or Library | Where Used | Why Required | Can It Be Removed? | Simple Explanation for Viva |
| --- | --- | --- | --- | --- |
| `helmet` | `backend/app.js` | Sets security HTTP headers (CSP, HSTS, `X-Content-Type-Options`) | No (weakens security) | Middleware that automatically adds protective HTTP response headers against XSS and clickjacking. |
| `cors` | `backend/app.js` | Allows React frontend (`:5173`) to call Express API (`:5000`) with cookies | No (browser blocks API calls) | Middleware that tells browsers which frontend origins are trusted to talk to our backend. |
| `express-rate-limit` | `backend/app.js`, `backend/routes/authRoutes.js`, `submissionRoutes.js` | Stops brute-force password guessing and API flooding | No (security risk) | Middleware that counts requests per IP and temporarily blocks spammy clients with HTTP 429. |
| `cookie-parser` | `backend/app.js`, `authMiddleware.js` | Reads `HttpOnly` JWT cookie (`oh_token`) and CSRF cookie (`oh_csrf`) | No (auth depends on it) | Middleware that parses the HTTP `Cookie` header into `req.cookies` so we don't store JWTs in `localStorage`. |
| `csrfGuard` (Origin + double-submit token) | `backend/middleware/securityMiddleware.js` | Stops cross-site request forgery on cookie-authenticated mutations | No (security risk) | Checks that browser write requests come from our allowed `CLIENT_URL` and carry a matching `X-CSRF-Token` header. |
| `sanitizeNoSql` | `backend/middleware/securityMiddleware.js` | Removes `$...` operator keys and `__proto__` keys from request input | No (security risk) | Recursive middleware that prevents attackers from injecting MongoDB operators like `{ "$ne": "" }` into JSON requests. |
| SSRF Guard (`dns.lookup` + IP check) | `backend/utils/urlSecurity.js` | Stops Smart URL Importer from calling `localhost`, private LANs, or cloud metadata | No (critical security risk) | Checks the resolved IP address of every URL (and redirect hop) before fetching external web pages. |
| Magic-byte validation | `backend/middleware/uploadMiddleware.js` | Rejects fake files renamed to `.pdf`, `.png`, `.docx`, or `.xlsx` | No (security risk) | Reads the first few raw bytes of an uploaded file to confirm its real format matches its extension. |

## 2. External API Integration & Scheduling

| Concept or Library | Where Used | Why Required | Can It Be Removed? | Simple Explanation for Viva |
| --- | --- | --- | --- | --- |
| Built-in `fetch()` + `AbortController` | `backend/services/externalSyncService.js`, `emailService.js` | Calls Remotive, Arbeitnow, Adzuna India, and Resend APIs with timeouts | No (needed for live APIs) | An extension of REST API & async/await concepts: our backend acts as a client calling official external REST APIs. |
| `node-cron` | `backend/services/externalSyncService.js` | Runs external opportunity sync every 12 hours automatically | Only if using external cron calling `/api/import/cron-sync` | Schedules a JavaScript function to run on a repeating timer inside Node.js (`0 */12 * * *`). |
| `nodemailer` (and Resend HTTP API) | `backend/services/emailService.js` | Sends real password reset emails in production | Only if password reset email delivery is unused | Connects to SMTP/Resend to email single-use hashed password reset links without exposing tokens in API responses. |

## 3. File Processing & Validation Libraries

| Concept or Library | Where Used | Why Required | Can It Be Removed? | Simple Explanation for Viva |
| --- | --- | --- | --- | --- |
| `multer` | `backend/middleware/uploadMiddleware.js`, `importRoutes.js` | Handles `multipart/form-data` uploads (resumes, certs, photos, CSV/XLSX) | No (Express doesn't parse file uploads built-in) | Express middleware that safely receives uploaded files, limits file size (2–5 MB), and checks file types. |
| `csv-parse` | `backend/controllers/importController.js` | Safely parses uploaded `.csv` files (handles quotes, commas, encodings) | No (manual `.split(',')` breaks on quoted fields) | Reliable CSV parser that respects commas inside quoted descriptions and avoids broken rows. |
| `exceljs` | `backend/controllers/importController.js` | Parses `.xlsx` spreadsheets safely in memory (replaces vulnerable `xlsx`/SheetJS) | Only if Excel import is dropped | Reads `.xlsx` files inside RAM without evaluating formulas or writing extracted ZIP files to disk. |
| `express-validator` | `backend/routes/*.js`, `validateMiddleware.js` | Declarative request validation (emails, passwords, MongoDB ObjectIds, enums) | Could be replaced with manual `if` checks, but cleaner | Middleware checks fields before controllers run and returns structured HTTP 422 errors. |

## 4. Database & Testing / Deployment Tools

| Concept or Library | Where Used | Why Required | Can It Be Removed? | Simple Explanation for Viva |
| --- | --- | --- | --- | --- |
| MongoDB Aggregation (`$group`, `$lookup`, `$project`) | `adminController.js`, `userController.js`, `opportunityService.js` | Computes live dashboard charts, category counts, and monthly trends inside MongoDB | Could use JS loops for tiny datasets, slower at scale | MongoDB's built-in pipeline for grouping and counting records on the database server efficiently. |
| Compound & Partial Unique Indexes | `models/Opportunity.js`, `Application.js`, `SavedOpportunity.js` | Prevents duplicate applications, bookmarks, and synced external listings | No (race-condition protection) | Database-level rules guaranteeing uniqueness even if two requests arrive at the same millisecond. |
| `crypto` (Node.js built-in) | `authController.js`, `securityMiddleware.js`, `uploadMiddleware.js` | Generates random filenames/reset tokens, SHA-256 hashes, constant-time secret compares | No | Built-in Node.js module for cryptographically strong random values and hashing. |
| Postman | `docs/OpportunityHub.postman_collection.json`, `postman/` | API testing and demonstration | Testing tool only | GUI tool to send HTTP requests (GET/POST/PUT/PATCH/DELETE) and verify JSON responses & status codes. |

## 5. Frontend Technologies (Outside Scope of BDF Backend Syllabus)
- **React 18 + Vite + Tailwind CSS + React Router DOM + Axios + Framer Motion + Three.js + Recharts + Lucide React + Sonner**: Used exclusively inside `frontend/` to render the View layer of MVC. They talk to the Express backend over REST JSON APIs (`/api/*`).
