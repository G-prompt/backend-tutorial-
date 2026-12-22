# Project Execution Report

## Online Complaint and Incident Reporting System

**Prepared:** 21 December 2026
**Project folder:** `online-complaint-reporting/`
**Technology:** Node.js 20.19+, Express 5, MongoDB/Mongoose, JWT, bcryptjs, Zod

This report explains what the backend does, how it was designed and implemented, how to understand its main code, what has been tested, and what remains to do before submission.

## 1. Executive summary

The API lets people submit complaints and incident reports and check their progress. Administrators review those reports and record status changes. The project follows the supplied backend workflow guide: understand the problem and scope, identify entities and relationships, define the API contract, implement and protect the business logic, test important success and failure cases, and document the handoff.

The complaint system lives in its own folder, separate from the class guide and attendance assignment.

## 2. Requirements and scope

**Problem:** Provide a traceable process for reporting safety, harassment, theft, property-damage, and other incidents.

**Users:**

- **Reporter:** register, log in, submit reports, and view or edit their own reports before review begins.
- **Administrator:** view all reports and reporter contact details, and move reports through the review workflow.

**Included:** registration and login, protected report operations, owner checks, report status history, filtering and pagination, input validation, consistent errors, security middleware, automated tests, and documentation.

**Deferred:** anonymous reports, file attachments, email/SMS notifications, public browsing, administrator management through the public API, hosting, and deployment.

**Business assumptions:** Reports may be edited only while `submitted`. Reports are retained; there is no delete endpoint. `resolved` and `rejected` are final statuses. Report ownership is derived from the authenticated account, never a `userId` supplied by the client.

## 3. Execution workflow

1. **Understand the system:** identify the problem, reporter/admin roles, their user journeys, and the project's boundaries.
2. **Gather requirements:** distinguish core features from optional enhancements, document assumptions, and identify privacy and access-control needs.
3. **Identify entities:** define `User` and `Report`, their fields, constraints, and lifecycle statuses.
4. **Map relationships:** one user can submit multiple reports; each report has one owner.
5. **Define the API contract:** specify routes, request fields, response shapes, status codes, and access rules.
6. **Plan the architecture:** separate configuration, models, middleware, routes, services, validation, and tests.
7. **Implement vertical slices:** authentication, authenticated profile, report workflows, and administrator review.
8. **Test and document:** check invalid requests, authentication/authorization rules, status transitions, response privacy, and failure behavior; document setup and handoff.

**Request lifecycle:** Helmet and request logging → JSON parsing/body-size limit → route validation → authentication/role check → route handler → service business rules → MongoDB model → response or centralized error handler.

![Code screenshot: Express security middleware, routes, and errors](report-assets/01-security-pipeline.png)

*Figure 1. Middleware and route setup in `src/app.js`.*

## 4. MongoDB data model

The API stores data in two MongoDB collections. Mongoose adds `createdAt` and `updatedAt` timestamps. A unique index protects email uniqueness; report indexes help with ownership history and status/category filtering.

| Collection | Important fields | Main rules |
| --- | --- | --- |
| `users` | `name`, `email`, `passwordHash`, `role`, timestamps | Email is normalized and unique. Password hashes are hidden by default. Roles are `user` or `admin`; public registration only creates `user` accounts. |
| `reports` | `title`, `description`, `category`, `location`, `incidentDate`, `status`, `submittedBy`, `reviewedBy`, `adminNote`, `statusHistory`, timestamps | Owner reference is immutable. Categories and statuses are constrained. Status history records the acting user, time, and optional administrator note. |

**Relationship:** One `User` can own many `Reports`; each report belongs to exactly one submitting user. Knowing a report ID alone does not grant access.

**Lifecycle:** `submitted → in_review → resolved`; a report may instead be rejected from `submitted` or `in_review`. Resolved and rejected reports cannot be reopened in this release.

![Code screenshot: MongoDB report model, status fields, and indexes](report-assets/02-report-schema.png)

*Figure 2. The Mongoose report schema in `src/models/Report.js`.*

## 5. REST API

**Base URL:** `http://localhost:3000/api/v1`

| Endpoint | Access | Purpose |
| --- | --- | --- |
| `POST /auth/register` | Public | Create a reporter account (`201`). |
| `POST /auth/login` | Public | Verify credentials and return a JWT (`200`). |
| `GET /users/me` | Bearer token | Return the authenticated user's safe profile. |
| `POST /reports` | Reporter | Create a report owned by the authenticated user (`201`). |
| `GET /reports` | Reporter/admin | List own/all reports with optional filters and pagination. |
| `GET /reports/:id` | Owner/admin | Retrieve a visible report; non-owned reports return `404`. |
| `PATCH /reports/:id` | Owner | Edit allowed fields only while the report is submitted. |
| `PATCH /reports/:id/status` | Admin | Change status and append a history entry. |
| `GET /health` | Public | Check readiness; returns `503` if MongoDB is disconnected. |

Success responses use `{ "success": true, "data": ... }`. Errors use `{ "success": false, "error": { "code": "...", "message": "...", "details": [] } }`. See [API documentation](docs/API.md) and the [OpenAPI specification](docs/openapi.yaml) for full request and response examples.

## 6. Authentication, authorization, and security

Registration hashes passwords with bcrypt. Login compares the submitted password with the hash, then issues a signed, expiring JWT. Authentication middleware verifies the signature and algorithm, reloads the current user and role from MongoDB, and attaches that user to the request.

Authentication answers **“Who are you?”** Authorization answers **“What may you do?”** A valid JWT does not let a reporter read another person's reports: service queries are filtered by the authenticated owner. Administrator-only operations have a separate role check. Administrator notes are omitted from reporter responses.

![Code screenshot: JWT verification and current-user lookup](report-assets/03-jwt-authentication.png)

*Figure 3. Authentication middleware in `src/middleware/verifyAuth.js`.*

![Code screenshot: owner-scoped report queries](report-assets/04-report-ownership.png)

*Figure 4. Ownership filters in `src/services/reportService.js`.*

Additional protections:

- Zod validates request bodies and queries, rejects unexpected fields, and checks date formats and limits.
- Helmet sets security headers. JSON request bodies are limited to 10 KB.
- Authentication endpoints are rate limited to 20 requests per 15 minutes.
- Request logging avoids bodies, credentials, tokens, and query values.
- Error responses do not expose stack traces or database internals.
- Secrets are read from environment configuration; `.env` is ignored by Git.

![Code screenshot: administrator status transitions and audit history](report-assets/05-status-workflow.png)

*Figure 5. Status rules and history updates in `src/services/reportService.js`.*

## 7. Testing and verification

Verification completed for this report:

- **`npm.cmd test`:** 9 tests passed, 0 failed.
- **`npm.cmd audit`:** 0 known vulnerabilities.
- **`node --check`:** all 20 JavaScript files in `src`, `scripts`, and `test` pass syntax validation.

The tests cover attempts to self-assign administrator privileges, invalid requests, missing or malformed JWTs, security headers and database readiness, impossible dates and owner overrides, bcrypt password byte limits, allowed status transitions, administrator-note privacy, and admin-role authorization.

![Code screenshot: representative API and business-rule tests](report-assets/06-test-evidence.png)

*Figure 6. Test cases in `test/api.test.js`.*

> **Database testing limitation:** No MongoDB server is configured in this workspace. Automated tests cover API guards and business rules without a database; they do not verify real MongoDB registration, persistence, or report retrieval. The readiness test confirms that the API returns `503` while MongoDB is disconnected.

## 8. Run locally and complete the live workflow

Use Node.js 20.19 or later. Start a local MongoDB service or configure a MongoDB Atlas connection, then open PowerShell in the `online-complaint-reporting` folder:

```powershell
npm.cmd install
Copy-Item .env.example .env
# Set MONGODB_URI and a unique JWT_SECRET of at least 32 characters.
npm.cmd run create-admin
npm.cmd start
npm.cmd test
```

Set `ADMIN_NAME`, `ADMIN_EMAIL`, and a strong `ADMIN_PASSWORD` for the one-time administrator setup. The script refuses to promote an existing account. Remove the bootstrap values after creating the administrator.

Before submission, run the live workflow: register a reporter → log in → submit a report → list the reporter's reports → log in as administrator → change the report to `in_review`, then `resolved` → verify the reporter sees only permitted fields.

## 9. Project layout and deliverables

- `src/config/` — validated environment and MongoDB connection.
- `src/models/` — User and Report schemas.
- `src/routes/`, `src/middleware/`, `src/services/`, `src/validation/` — HTTP routes, request checks, business rules, and schemas.
- `scripts/createAdmin.js` — initial administrator setup.
- `test/api.test.js` — API and domain tests.
- `docs/API.md`, `docs/openapi.yaml`, `docs/DATA_MODEL.md` — API and database documentation.
- `PROJECT_EXECUTION_REPORT.md` — this report.
- `report-assets/` — code screenshots embedded above.

## 10. How to explain this project in class

Start with the two user roles and explain the one-to-many relationship between users and reports. JWT middleware identifies the caller; owner filters prevent cross-user access; role middleware restricts review actions; the service layer enforces the report lifecycle; and Mongoose stores the data. Tests verify what happens when requests are invalid or the caller lacks permission.

**Remaining submission work:** test against a real MongoDB instance, push the source to your GitHub repository, and include the repository URL. No GitHub remote or deployment host was provided, so this project has not been published or deployed.
