# OpportunityHub

> **Discover Opportunities. Build Your Future.**

OpportunityHub is a full-stack student internship, hackathon, workshop, competition, seminar, startup opportunity, and scholarship management platform built with **React + Vite + Tailwind CSS + Framer Motion**, **Node.js + Express (MVC REST API)**, and **MongoDB Atlas (Mongoose)**.

---

## Features

- **Three Dedicated Role Workspaces**
  - **Student Dashboard:** Overview stats from MongoDB, profile completion bar, resume/certificate/photo uploads, skill-based discovery, application submission & withdrawal, saved opportunities, real-time notifications.
  - **Organizer / Recruiter Dashboard:** Organization profile & logo upload, verification badge tracking, draft/publish/edit/delete opportunities, applicant pipeline review, secure resume downloads, status updates with automatic student notifications, Recharts analytics.
  - **Admin Dashboard:** Live MongoDB aggregation analytics, user activation/suspension, organizer verification workflow, opportunity moderation & featuring, application monitoring, category management, and **streaming CSV exports** using Node.js Readable/Transform/Duplex/Writable streams.
- **Public Discovery Experience**
  - Responsive landing page with sticky navbar, animated hero, live category counts from MongoDB, featured & latest opportunities, search, filters (category, skills, mode, payment type, location, deadline), sorting, and pagination.
- **Security**
  - HttpOnly JWT cookies (`oh_token`), `bcryptjs` password hashing (12 rounds), `helmet`, strict CORS with credentials, rate limiting on auth & API routes, `express-validator`, Multer MIME/extension/size guards, path-traversal protection, and backend ownership checks.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 18, Vite, JavaScript, Tailwind CSS, Framer Motion, React Router DOM, Axios, Lucide React, Recharts, React Hook Form, Sonner |
| Backend | Node.js, Express.js (MVC), Mongoose, JWT, bcryptjs, cookie-parser, cors, helmet, express-rate-limit, express-validator, Multer, Node.js Streams |
| Database | **MongoDB Atlas** (exclusive database — no SQLite/local fallback) |
| API Testing | Postman Collection + Environment (`postman/`) + optional Newman CLI |

---

## Project Structure

```text
opportunityhub/
├── backend/
│   ├── config/db.js
│   ├── models/ (User, Category, Opportunity, Application, Document, Notification, SavedOpportunity)
│   ├── controllers/ (auth, user, opportunity, category, application, document, savedOpportunity, notification, admin)
│   ├── routes/ (matching REST route files)
│   ├── middleware/ (auth, role, upload, validate, error, notFound)
│   ├── services/ (notificationService, opportunityService)
│   ├── utils/ (ApiError, asyncHandler, generateToken, fileHelper, csvExporter)
│   ├── scripts/ (seedCategories.js, seedAdmin.js, seedDemo.js)
│   ├── uploads/ (resumes/, certificates/, profiles/, exports/)
│   ├── app.js
│   ├── server.js
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── index.html
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── src/
│       ├── components/ (common, layout, opportunities, dashboard, charts, forms)
│       ├── pages/ (public, auth, student, organizer, admin)
│       ├── context/AuthContext.jsx
│       ├── hooks/ (useAuth, useDebounce)
│       ├── routes/ProtectedRoute.jsx
│       ├── services/ (api.js, index.js)
│       ├── utils/ (formatters.js, iconMap.js)
│       ├── styles/index.css
│       ├── App.jsx
│       └── main.jsx
├── postman/
│   ├── OpportunityHub.postman_collection.json
│   ├── OpportunityHub.postman_environment.json
│   └── README.md
└── README.md
```

---

## MongoDB Atlas Setup

1. Create a free cluster in [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Under **Database Access**, create a database user with read/write permissions.
3. Under **Network Access**, add your IP address (or `0.0.0.0/0` for temporary development).
4. Click **Connect → Drivers** and copy your connection string:
   ```text
   mongodb+srv://<username>:<password>@<cluster>.mongodb.net/opportunityhub?retryWrites=true&w=majority
   ```
5. Store it in `backend/.env` as `MONGO_URI`. **Never commit `.env` to Git.**

---

## Environment Configuration

Copy `backend/.env.example` to `backend/.env`:

```env
PORT=5000
NODE_ENV=development
MONGO_URI=your_mongodb_atlas_connection_string
JWT_SECRET=replace_with_a_long_random_secret_string
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
COOKIE_SECURE=false
COOKIE_SAME_SITE=lax
ADMIN_NAME=OpportunityHub Admin
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=change_this_password

# External Opportunity Synchronization (default: every 12 hours)
EXTERNAL_SYNC_INTERVAL_HOURS=12
# Optional: Official Adzuna India API (https://developer.adzuna.com/)
# Remotive and Arbeitnow work without API keys.
ADZUNA_APP_ID=
ADZUNA_APP_KEY=
```

---

## Real-World External Opportunities

OpportunityHub supports both **Internal Opportunities** (created by admin-approved recruiters) and **External Opportunities** (imported via verified public APIs, Smart URL Importer, CSV/Excel bulk upload, manual admin listing, or student community suggestions). All imported listings enter **Pending Review** and must be approved by an Admin before appearing to students.

### Verified External Sources
| Provider | Auth | Coverage | Notes |
| --- | --- | --- | --- |
| **Remotive** (`remotive.com/api/remote-jobs`) | Free, no key required | Global / Remote (incl. India-eligible) | Attribution + link-back required; recommends ≤ 4 polls/day (default: 12h). |
| **Arbeitnow** (`arbeitnow.com/api/job-board-api`) | Free, no key required | Europe & Remote | Aggregates public ATS feeds (Greenhouse, SmartRecruiters, etc.). |
| **Adzuna India** (`api.adzuna.com/v1/api/jobs/in/search/1`) | Requires free `ADZUNA_APP_ID` & `ADZUNA_APP_KEY` | India | Disabled by default until keys from `developer.adzuna.com` are added to `backend/.env`. |

### Hosting Limitation for Scheduled Sync (`node-cron`)
Scheduled synchronization runs inside the Express backend process via `node-cron` (default: every 12 hours). On **serverless functions or free-tier platforms that sleep after inactivity** (e.g., sleeping Render/Railway dynos, Vercel serverless), in-process cron jobs will not fire while the server is asleep. In those deployments, trigger `POST /api/import/sync` from an external scheduler (GitHub Actions / cron-job.org) or use an always-on host.

---

## Running Locally

### 1. Backend Setup & Seeding

```bash
cd backend
npm install

# Copy env template and fill in your MongoDB Atlas URI, JWT_SECRET, and ADMIN_PASSWORD
cp .env.example .env

# Seed the 7 official categories (safe to rerun)
npm run seed:categories

# Seed the admin account from backend/.env (never publicly registrable)
npm run seed:admin

# Optional: Seed clearly labeled [DEMO] accounts & sample opportunities for development
npm run seed:demo

# Start backend dev server on http://localhost:5000
npm run dev
```

### 2. Frontend Setup

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

The React app will start at **http://localhost:5173** and proxy `/api` requests automatically to `http://localhost:5000`.

### Demo Accounts (only if you ran `npm run seed:demo`)
- Student: `demo.student@opportunityhub.local`
- Verified Organizer: `demo.organizer@opportunityhub.local`
- Pending Organizer: `demo.pending@opportunityhub.local`
- Default demo password: `DemoPass@2026!` (override via `DEMO_SEED_PASSWORD` in `.env`)

---

## API Overview (`/api`)

| Group | Endpoints |
| --- | --- |
| Health | `GET /health` |
| Auth | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `POST /auth/forgot-password`, `POST /auth/reset-password` |
| Users | `GET /users/profile`, `PUT /users/profile`, `GET /users/:id`, `GET /users/dashboard/student`, `GET /users/dashboard/organizer` |
| Categories | `GET /categories`, `POST /categories` (Admin), `PUT /categories/:id` (Admin), `DELETE /categories/:id` (Admin) |
| Opportunities | `GET /opportunities`, `GET /opportunities/:id`, `POST /opportunities`, `PUT /opportunities/:id`, `PATCH /opportunities/:id/status`, `DELETE /opportunities/:id` |
| Applications | `POST /applications`, `GET /applications/my`, `GET /applications`, `GET /applications/:id`, `PATCH /applications/:id/status`, `DELETE /applications/:id` |
| Documents | `POST /documents/upload`, `GET /documents`, `GET /documents/:id/download`, `DELETE /documents/:id` |
| Saved | `POST /saved`, `GET /saved`, `DELETE /saved/:id` |
| Notifications | `GET /notifications`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all` |
| Admin | `GET /admin/dashboard`, `GET /admin/users`, `GET /admin/organizers`, `GET /admin/opportunities`, `GET /admin/applications`, `PATCH /admin/organizers/:id/verification`, `PATCH /admin/users/:id/status`, `GET /admin/export/:entity` |
| Import Centre (Admin) | `GET /import/stats`, `GET /import/sources`, `PATCH /import/sources/:id`, `POST /import/sync`, `POST /import/sources/:id/sync`, `GET /import/logs`, `POST /import/url-preview`, `POST /import/manual`, `GET /import/template`, `POST /import/bulk-preview`, `POST /import/bulk-commit`, `GET /import/review`, `PATCH /import/review/:id` |
| Community Submissions | `POST /submissions` (Student), `GET /submissions/my` (Student), `GET /submissions` (Admin), `PATCH /submissions/:id/review` (Admin) |
| External Tracker | `GET /external-applications`, `POST /external-applications`, `PATCH /external-applications/:id`, `DELETE /external-applications/:id` (Student) |
| Recommendations | `GET /opportunities/recommendations` (Student — deterministic skill/interest/branch matching) |

---

## File Uploads & Streaming CSV Exports

- **File Uploads (`POST /api/documents/upload`):** Handled by Multer with unique random filenames, extension + MIME allowlists, size limits (5 MB resumes/certificates, 2 MB photos/logos), metadata stored in MongoDB, and secure downloads guarded by authorization and path-traversal checks.
- **CSV Streaming (`GET /api/admin/export/:entity`):** Supported entities: `users`, `organizers`, `opportunities`, `applications`. Streams Mongoose `.cursor()` directly through a `CsvTransformStream` (`Transform`), `ByteCounterDuplex` (`Duplex` + `Buffer`), and Express HTTP response (`Writable`) using `pipe()` with RFC 4180 escaping and formula-injection protection.

---

## Postman Testing

Import both files from `postman/` into Postman and follow [postman/README.md](postman/README.md).

---

## Troubleshooting

- **`MONGO_URI is missing or still set to the placeholder`**: Edit `backend/.env` and replace `MONGO_URI` with your MongoDB Atlas connection string.
- **Atlas connection timeout**: Whitelist your current IP address under MongoDB Atlas → Network Access.
- **Cookies not sent in browser**: Ensure `CLIENT_URL` in `backend/.env` matches the exact frontend origin (`http://localhost:5173`) and `COOKIE_SECURE=false` for local HTTP development.
- **Windows PowerShell blocks `npm`**: Use `npm.cmd` instead of `npm` or run via Command Prompt (`cmd`).

---

## Security Hardening & Production Deployment Checklist

1. **Secrets & Rotation (`backend/.env` is gitignored — never commit it):**
   - Generate a fresh `JWT_SECRET` (≥ 32 random bytes): `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` — rotating invalidates existing sessions cleanly.
   - Rotate `ADMIN_PASSWORD` by updating `backend/.env` and re-running `npm run seed:admin` (or changing it inside the DB via hashed update).
   - Set a unique `SYNC_CRON_SECRET` (≥ 16 random chars) for `POST /api/import/cron-sync`.
2. **MongoDB Atlas Least-Privilege & Network Access:**
   - Create a dedicated app database user with **`readWrite` only** on the `opportunityhub` database (not `Atlas Admin`).
   - Replace any temporary `0.0.0.0/0` Network Access rule with your hosting provider's outbound static IPs (or Atlas VPC peering / Private Endpoint).
3. **Production HTTPS, Cookies & CORS:**
   - Set `NODE_ENV=production`, `COOKIE_SECURE=true`, `COOKIE_SAME_SITE=lax` (use `none` only with `COOKIE_SECURE=true` across different subdomains/domains), and set `CLIENT_URL` / `APP_URL` to exact HTTPS origins.
   - Ensure the reverse proxy forwards `X-Forwarded-Proto: https` (`app.set('trust proxy', 1)` is already enabled).
4. **Password Reset Email Provider:**
   - Configure **either** `RESEND_API_KEY` + `EMAIL_FROM` **or** `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`. Without email credentials, production mode returns the generic anti-enumeration response and never exposes reset tokens.
5. **External Cron Scheduler (for sleeping/serverless hosts):**
   - Trigger `POST https://your-api.com/api/import/cron-sync` every 12 hours with header `X-Sync-Secret: <SYNC_CRON_SECRET>` from GitHub Actions, cron-job.org, or Render Cron Jobs.
6. **File Uploads:**
   - Legacy `.xls` and `.svg` logos are rejected; bulk imports accept `.csv` (parsed with `csv-parse`) and `.xlsx` (parsed in-memory with `exceljs`, validated by ZIP magic bytes, capped at 5 MB and 200 rows).
   - Uploaded document types are verified by magic-byte file headers.
