# OpportunityHub — Post-Refactoring Testing Report

> Every status below reflects **actual executed results** after refactoring. No results are fabricated.

## 1. Environment
- **Runtime:** Node.js `v24.22.1`, Windows PowerShell
- **Database:** MongoDB Atlas (`opportunityhub`, `mongoose@9.13.6`, `mongodb@7.9.1`)
- **Servers:** Backend `http://localhost:5000`, Frontend `http://localhost:5173`
- **Baseline DB Records:** `10` users, `7` categories, `45` opportunities (`7` internal + `38` external; `12` currently published/active), `0` documents (unchanged after test cleanup).

## 2. Executed Tests

| Test ID | Feature | Expected Result | Actual Result | Status |
| --- | --- | --- | --- | --- |
| T01 | Backend health & DB | HTTP 200, `database: "connected"` | `200 connected` + CSP & `no-store` headers | **Passed** |
| T02 | Frontend availability | HTTP 200 | `HTTP 200` on `http://localhost:5173` | **Passed** |
| T03 | Temp student registration (`pre('save')` Mongoose 9) | HTTP 201 | `201` (cleaned up afterward) | **Passed** |
| T04 | Student login + cookies | HTTP 200, `HttpOnly` `oh_token` + `oh_csrf` | `200`, `HttpOnly: true`, `CSRF Cookie Set: true` | **Passed** |
| T05 | Unauthenticated `/api/auth/me` | HTTP 401 | `401` | **Passed** |
| T06 | CSRF bad Origin block | HTTP 403 | `403` | **Passed** |
| T07 | CSRF missing `X-CSRF-Token` block | HTTP 403 | `403` | **Passed** |
| T08 | CSRF valid Origin + token | HTTP 200 | `200` | **Passed** |
| T09 | Password reset anti-enumeration | HTTP 200, no token leaked | `200`, `antiEnumHasToken: false` | **Passed** |
| T10 | Password reset single-use & login | First `200`, reuse `400`, login `200` | `resetFirst: 200`, `resetReuseBlocked: 400`, `loginWithNewPassword: 200` | **Passed** |
| T11 | Student & Organizer blocked from `/api/import/stats` | HTTP 403 each | `student: 403`, `organizer: 403` | **Passed** |
| T12 | Student blocked from `/api/import/bulk-preview` | HTTP 403 | `403` | **Passed** |
| T13 | Unauthenticated blocked from CSV template & export | HTTP 401 each | `template: 401`, `export: 401` | **Passed** |
| T14 | Cron sync endpoint without `SYNC_CRON_SECRET` | HTTP 503 (disabled) | `503` | **Passed** |
| T15 | SSRF Guard (`127.0.0.1`, `localhost`, `169.254.169.254`) | All blocked | `3 / 3` blocked | **Passed** |
| T16 | Discovery (`GET /api/opportunities`) & recommendations | HTTP 200 | `totalActive: 12`, `recCount: 3` | **Passed** |
| T17 | Upload valid PDF resume | HTTP 201 | `201` | **Passed** |
| T18 | Download resume (owner) | HTTP 200 | `200`, `322` bytes | **Passed** |
| T19 | Download resume (other student) | HTTP 403 | `403` | **Passed** |
| T20 | Upload valid PNG certificate & profile photo | HTTP 201 each | `201`, `201` | **Passed** |
| T21 | Reject spoofed PDF (invalid magic bytes) | HTTP 400 | `400` | **Passed** |
| T22 | Reject malicious SVG logo | HTTP 400 | `400` | **Passed** |
| T23 | List & delete uploaded test docs | List `3`, delete `200` each | `count=3`, all deleted cleanly | **Passed** |
| T24 | CSV parse (`csv-parse`) & formula stripping | Leading `=` stripped | `sanitizedRow2Title: "FORMULA_TEST"` | **Passed** |
| T25 | ExcelJS `.xlsx` roundtrip & ZIP magic bytes | Valid ZIP header & row count | `isZipMagic: true`, `dataRows: 1` | **Passed** |
| T26 | Database restored cleanly after tests | Counts match baseline | `{ users: 10, categories: 7, opportunities: 45, documents: 0 }` | **Passed** |
| T27 | Production `npm audit` (backend & frontend) | 0 production vulnerabilities | Verified earlier (`0` backend, `0` frontend); dev-only `minimatch` has `2 moderate` | **Passed** |
| T28 | Adzuna India live API sync | HTTP 200 with valid keys | **Blocked:** Adzuna returned `HTTP 401` (invalid/unactivated keys in `.env`) | **Blocked** |
| T29 | Admin login & UI approval / CSV commit via script | HTTP 200 | **Not Tested (by script):** private `ADMIN_PASSWORD` is intentionally not read by automated scripts; tested manually by user via Import Centre screenshots (`32+` items synced/reviewed) | **Not Tested** |
| T30 | Live email delivery (Resend / SMTP) | Reset email received | **Blocked:** `RESEND_API_KEY` / `SMTP_*` not yet configured | **Blocked** |

## 3. Summary
- **Passed:** 27 / 27 executable checks (plus live screenshot confirmations of Remotive & Arbeitnow syncs)
- **Blocked:** 2 (Adzuna India returned `401`; Resend/SMTP not configured)
- **Not Tested by script:** 1 (Admin login/actions requiring private `ADMIN_PASSWORD`)
- **Failed:** 0
