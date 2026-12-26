# OpportunityHub — Postman API Testing Guide

This directory contains the importable Postman collection and environment for testing the **OpportunityHub** REST API.

- `OpportunityHub.postman_collection.json` — **OpportunityHub API Collection**
- `OpportunityHub.postman_environment.json` — **OpportunityHub Local Environment**

## 1. Authentication Method (HttpOnly Cookies)

OpportunityHub uses **HttpOnly JWT cookies (`oh_token`)** as its single canonical authentication method.  
Postman automatically manages cookies via its **built-in Cookie Jar** when you call `POST /auth/register`, `POST /auth/login`, or `POST /auth/logout` against `{{baseURL}}`.

> **Tip:** The environment includes `studentToken`, `organizerToken`, and `adminToken` keys for easy tracking, but the backend intentionally authenticates via the `oh_token` HttpOnly cookie so there are no conflicting auth mechanisms. Whenever you switch roles during manual testing, simply run the relevant login request (`Login as Student`, `Login as Organizer`, or `Login as Admin`) to replace the active cookie in Postman's Cookie Jar.

## 2. Import Steps

1. Open **Postman**.
2. Click **Import** (top left).
3. Select both files:
   - `postman/OpportunityHub.postman_collection.json`
   - `postman/OpportunityHub.postman_environment.json`
4. In the top-right environment dropdown, choose **OpportunityHub Local Environment**.

## 3. Configure Environment Variables

Verify the following values inside **OpportunityHub Local Environment**:

| Variable | Default | Notes |
| --- | --- | --- |
| `baseURL` | `http://localhost:5000/api` | Update if your backend uses a different port |
| `studentEmail` | `postman.student@opportunityhub.local` | Test student account |
| `studentPassword` | `StudentPass@123` | Meets 8+ chars with letters & numbers |
| `organizerEmail` | `postman.organizer@opportunityhub.local` | Test organizer account |
| `organizerPassword` | `OrganizerPass@123` | Meets 8+ chars with letters & numbers |
| `adminEmail` | `admin@example.com` | Must match `ADMIN_EMAIL` in `backend/.env` |
| `adminPassword` | `change_this_password` | Must match `ADMIN_PASSWORD` in `backend/.env` |

## 4. Recommended Execution Order

Before running the collection:
1. Ensure `backend/.env` has a valid **MongoDB Atlas** `MONGO_URI` and JWT secret.
2. Seed the categories and admin account:
   ```bash
   cd backend
   npm run seed:categories
   npm run seed:admin
   npm run dev
   ```
3. Run the collection folders in order using Postman's **Collection Runner**:
   1. **Authentication** — registration (student & organizer), duplicate email (409), invalid input (422), invalid login (401), valid logins, `/auth/me`, unauthenticated access (401).
   2. **Categories** — public list (auto-captures `categoryId`).
   3. **Students** — student profile view/update, student dashboard, RBAC checks against organizer/admin routes (403).
   4. **Organizers** — organizer login, profile update, organizer dashboard, RBAC checks against student/admin routes (403).
   5. **Opportunities** — create, list, get by ID, update, search, filter, sort, pagination, invalid ID (422), ownership checks, delete.
   6. **Documents** — attach a PDF/image file manually in Postman for `Upload Resume`, `Upload Certificate`, `Upload Profile Image`, test download & delete.
   7. **Applications** — apply as student, duplicate application prevention (409), student applications, organizer applicants, update status, invalid status rejection (422).
   8. **Saved Opportunities** — save, duplicate prevention (409), view, remove.
   9. **Notifications** — list notifications, mark single read, mark all read.
   10. **Admin** — admin login, dashboard analytics, users, organizers, verify organizer, suspend/reactivate user, opportunities, applications, CSV streaming exports.

## 5. Run with Newman CLI (Optional)

If Newman is installed globally (`npm install -g newman`):

```bash
newman run postman/OpportunityHub.postman_collection.json \
  -e postman/OpportunityHub.postman_environment.json \
  --delay-request 150
```

> **Note:** For the **Documents → Upload** requests, Postman/Newman requires local sample files selected in the form-data `file` field. Run those requests interactively in Postman with a small PDF/PNG/JPG file, and test invalid file types (e.g. `.txt`) or oversized files (> 5 MB) to confirm 400 validation errors.

## 6. Interpreting Results

Every test script asserts:
- Expected HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `422`)
- Consistent JSON envelope `{ success: boolean, message: string, data: ... }`
- Captured IDs (`categoryId`, `opportunityId`, `applicationId`, `savedId`, `notificationId`, `studentId`, `organizerId`) stored automatically into the environment.
