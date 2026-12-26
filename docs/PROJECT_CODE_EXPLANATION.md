# OpportunityHub — Complete Project Code Explanation

> Written in simple English for a **B.Tech Year 2** student preparing to explain OpportunityHub line by line during evaluation.

---

## 1. Big Picture (Concepts 1–8)

1. **What is OpportunityHub?** A centralized full-stack platform connecting **Students**, **Organizers/Recruiters**, and **Admins** for internships, hackathons, workshops, competitions, seminars/webinars, startup opportunities, and scholarships — combining internal recruiter postings with admin-reviewed real-world external listings.
2. **Problem it solves:** Students otherwise have to check dozens of scattered portals and track applications manually; organizers lack a single verified place to manage applicants; admins need verification control to keep spam off the platform.
3. **Why Node.js?** Runs JavaScript on the server with non-blocking asynchronous I/O, ideal for handling many concurrent API requests and external API sync calls.
4. **Why Express.js?** Minimal web framework that makes defining routes, middleware, JSON parsing, and error handling clean and structured.
5. **Why MongoDB Atlas?** Cloud-hosted NoSQL document database storing users, opportunities, applications, categories, documents, notifications, and external sync logs reliably without local DB setup.
6. **Why Mongoose?** Gives MongoDB clear schemas, field validation, `ObjectId` references (`populate()`), uniqueness constraints, and easy methods like `findOne()`, `findById()`, `create()`, and `save()`.
7. **What is MVC?**
   - **Model (`backend/models/`):** Defines data structure & validation rules in MongoDB.
   - **View (`frontend/`):** React UI that users see and click.
   - **Controller (`backend/controllers/`):** Handles business logic between routes and models.
8. **Backend folder structure:** `server.js` (startup), `app.js` (Express & middleware), `config/db.js` (Atlas connection), `models/`, `controllers/`, `routes/`, `middleware/`, `services/`, `utils/`.

---

## 2. Server Startup & Database Connection (Module 1 & Module 8)

- **File:** `backend/server.js` — `startServer()`
- **Flow:**
  1. `dotenv.config(...)` loads variables from `backend/.env` into `process.env`.
  2. `ensureUploadDirs()` creates local upload folders (`resumes`, `certificates`, `profiles`, `exports`).
  3. `connectDB()` connects Mongoose to MongoDB Atlas (`backend/config/db.js`).
  4. `ensureDefaultSources()` seeds Remotive, Arbeitnow, and Adzuna India metadata, then `startSyncScheduler()` starts the 12-hour `node-cron` job.
  5. `app.listen(PORT)` starts accepting HTTP requests on port `5000`.
- **Database connection:** `backend/config/db.js` → `connectDB()` validates `MONGO_URI`, turns on `strictQuery: true`, awaits `mongoose.connect(mongoUri)`, and logs connection events.

---

## 3. Schemas & Models (Module 8)

- `User.js`: stores both students (`college`, `degree`, `branch`, `skills`) and organizers (`organizationName`, `verificationStatus`: `pending` / `verified` / `rejected` / `suspended`). Its `pre('save')` hook hashes passwords automatically with `bcryptjs` (12 rounds). Its `toJSON` transform deletes `password` and reset tokens before sending any API response.
- `Opportunity.js`: stores internal recruiter opportunities AND external imported opportunities (`sourceType`, `sourceName`, `externalApplyURL`, `reviewStatus`, optional `deadline`).
- `Application.js`: connects `student` (`User`) and `opportunity` (`Opportunity`) with a unique compound index preventing duplicate applications.
- Other models: `Category.js`, `Document.js`, `Notification.js`, `SavedOpportunity.js`, `ExternalSource.js`, `ImportLog.js`, `OpportunitySubmission.js`, `ExternalApplication.js`.

---

## 4. Authentication & Authorization (Modules 4, 5 & 10)

### Student & Recruiter Registration
- **File:** `backend/controllers/authController.js` → `register()`
- **Endpoint:** `POST /api/auth/register`
- **Line-by-line flow:**
  1. Destructures fields from `req.body`.
  2. Blocks `role === 'admin'` immediately with HTTP `403`.
  3. Checks duplicate email via `User.findOne({ email: normalizedEmail })` → HTTP `409`.
  4. Forces `student` to `verified` and `organizer` to `pending` (`isVerified: false`) with initial `verificationHistory`.
  5. Saves via `User.create(userData)` (password hashed automatically by `User` model).
  6. Generates JWT via `generateToken(newUser._id, newUser.role)` and stores it in an **HttpOnly cookie** (`oh_token`) + paired CSRF cookie (`oh_csrf`).
  7. Returns HTTP `201` with safe user payload (never password hash).

### Login & Logout
- **Login:** `POST /api/auth/login` → `login()` loads user with `.select('+password')`, compares plain password against hash using `bcryptjs` (`existingUser.matchPassword(password)`), blocks suspended non-organizer accounts, sets `oh_token` + `oh_csrf` cookies, returns HTTP `200`.
- **Logout:** `POST /api/auth/logout` → `logout()` clears both cookies.

### Bearer Header vs Cookie-Based JWT (Important Viva Note)
- Classroom examples often pass `Authorization: Bearer <token>` and store tokens in `localStorage`.
- **OpportunityHub uses HttpOnly cookies (`oh_token`)** instead because JavaScript running in the browser cannot read an `HttpOnly` cookie, protecting against XSS token theft. We pair it with `SameSite` + Origin check + `X-CSRF-Token` to defend against CSRF.

### Middleware Chain
- `backend/middleware/authMiddleware.js` → `protect` (aliased `authenticateToken`): reads `req.cookies.oh_token`, verifies with `jwt.verify()`, reloads the user from MongoDB, assigns `req.user`, and calls `next()`.
- `backend/middleware/roleMiddleware.js` → `authorizeRoles(allowedRoles)`: higher-order middleware checking `allowedRoles.includes(req.user.role)`, returning HTTP `403` otherwise.
- `backend/middleware/roleMiddleware.js` → `requireVerifiedOrganizer`: reads fresh `verificationStatus`, `isVerified`, and `isActive` from MongoDB before allowing organizers to create/edit/delete opportunities or view applicants.

---

## 5. Opportunity CRUD, Search, Filter, Sort & Pagination (Modules 3 & 9)

- **File:** `backend/controllers/opportunityController.js` + `backend/services/opportunityService.js`
- **Create:** `POST /api/opportunities` (protected by `protect`, `authorize('organizer', 'admin')`, `requireVerifiedOrganizer`). Checks category exists, validates future deadline, forces `sourceType: 'internal'`, returns `201`.
- **Read list (search/filter/sort/paginate):** `GET /api/opportunities` → `getOpportunities()`:
  - Extracts `page`, `limit`, calculates `skip = (page - 1) * limit`.
  - Calls `buildOpportunityFilter(req.query)` using `$and` so multiple `$or` filters (search, `reviewStatus`, active non-expired deadline) don't collide.
  - Escapes search text with `escapeRegex()` so `$regex` searches literally and safely.
  - Sorts using `getOpportunitySort(req.query.sort)`.
  - Calls `Opportunity.find(filter).sort(sortOptions).skip(skip).limit(limit)`.
  - Hides unverified/rejected/suspended organizers' internal opportunities from public/student discovery.
- **Read single:** `GET /api/opportunities/:id` → enforces visibility, increments view count, attaches student saved/applied/external-tracker status and deterministic `recommendation` match breakdown.
- **Update & Delete:** `PUT /api/opportunities/:id`, `PATCH /api/opportunities/:id/status`, `DELETE /api/opportunities/:id` verify `String(opportunity.createdBy) === String(req.user._id)` (ownership check) unless the user is an `admin`.

---

## 6. Applications, External Opportunities, Files & Streams (Modules 6, 7 & 9)

- **Applications (`backend/controllers/applicationController.js`):** Students apply via `POST /api/applications` (blocked on external listings and duplicate applications), withdraw via `DELETE /api/applications/:id`. Verified organizers review applicants only for opportunities they own and update statuses (`Pending` → `Under Review` → `Shortlisted` → `Accepted` / `Rejected`), triggering student notifications.
- **External Integration (`backend/services/externalSyncService.js` & `controllers/importController.js`):** Fetches genuine listings from **Remotive** and **Arbeitnow** (and **Adzuna India** once API keys are configured), prevents duplicates using normalized URLs/IDs, saves them as `Pending Review` (never auto-published), and sweeps expired deadlines.
- **File Uploads (`backend/middleware/uploadMiddleware.js` & `controllers/documentController.js`):** Multer saves validated resumes/certificates (5 MB max) and profile/logo images (2 MB max, no `.svg`). Header magic bytes are checked (`%PDF`, PNG, JPEG, WEBP, DOCX/ZIP, DOC). Downloads enforce ownership/verified-organizer/admin access and path-traversal safety.
- **Bulk CSV / Excel Imports (`backend/controllers/importController.js`):** Uses `csv-parse` for `.csv` and `exceljs` in-memory for `.xlsx` (max 5 MB, 200 rows, formula prefixes stripped, duplicate preview before commit).
- **Streaming CSV Exports (`backend/utils/csvExporter.js`):** Admin `GET /api/admin/export/:entity` pipes Mongoose `.cursor()` (Readable) → `CsvTransformStream` (Transform) → `ByteCounterDuplex` (Duplex + Buffer) → Express `res` (Writable).
- **Error Handling (`backend/middleware/errorMiddleware.js`):** Centralized middleware catches `CastError` (400), duplicate key `11000` (409), `ValidationError` (422), JWT errors (401), and hides stack traces in production.

---

## 7. Example API Request & Response

### Example: Create Opportunity
**Request:** `POST /api/opportunities` (with valid verified-organizer `oh_token` cookie + `X-CSRF-Token`)
```json
{
  "title": "Backend Intern",
  "category": "<categoryObjectId>",
  "description": "Build REST APIs with Node.js and MongoDB.",
  "eligibility": "B.Tech CS/IT students",
  "location": "Remote",
  "mode": "Remote",
  "paymentType": "Paid",
  "stipend": "₹15,000/month",
  "deadline": "2027-06-30",
  "status": "Published"
}
```
**Response (`201 Created`):**
```json
{
  "success": true,
  "message": "Opportunity published successfully.",
  "data": {
    "opportunity": {
      "_id": "...",
      "title": "Backend Intern",
      "sourceType": "internal",
      "status": "Published",
      "reviewStatus": "Approved"
    }
  }
}
```
**Database Operation:** Inserts a new document into MongoDB's `opportunities` collection referencing `categories._id` and `users._id`.
