# Online Complaint and Incident Reporting System

A Node.js, Express and MongoDB REST API for submitting complaints and incident reports, tracking their status, and allowing authorized administrators to review them.

## Project brief and scope

- **Users:** Registered reporters and administrators.
- **Must have:** Account registration and login, protected report creation and viewing, ownership checks, report editing before review, administrator review, status history, validation and consistent errors.
- **Should have:** Filtered and paginated report lists and administrator notes.
- **Out of scope for this release:** Anonymous reports, file attachments, email/SMS notifications, public report browsing, and administrator account management through the public API.
- **Assumptions:** A reporter can edit only a report still in `submitted` status. Administrators can see all reports and reporter contact details. Reports are retained; the API has no delete endpoint.

## Technology

- Node.js 20.19+
- Express 5 REST API
- MongoDB with Mongoose
- JWT bearer tokens
- bcryptjs password hashing
- Zod request validation
- Helmet security headers and rate limiting on authentication endpoints

## Requirements

- Node.js 20.19 or later and npm
- A running MongoDB instance or MongoDB Atlas connection string

## Installation and configuration

```powershell
npm.cmd install
Copy-Item .env.example .env
```

Edit `.env`:

- `MONGODB_URI`: local MongoDB URL or an Atlas connection string.
- `JWT_SECRET`: a unique random secret of at least 32 characters. Do not reuse the example.
- `JWT_EXPIRES_IN`: token lifetime accepted by `jsonwebtoken` (default `1h`).
- `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`: one-time values used by the administrator setup command. Use a unique password of at least 12 characters.

Create the initial administrator account once:

```powershell
npm.cmd run create-admin
```

The command refuses to promote an existing account. After setup, remove the `ADMIN_*` entries from `.env` if they are no longer needed.

## Run and test

```powershell
npm.cmd start
npm.cmd run dev
npm.cmd test
```

The server listens on `http://localhost:3000` by default. `GET /api/v1/health` returns `200` only when MongoDB is connected.
The automated tests cover API validation, authentication guards, role rules, status transitions, and response privacy without requiring a running database. Use a MongoDB instance to manually verify database-backed registration, login, and report workflows.

## Main API flows

1. Register at `POST /api/v1/auth/register`, then sign in at `POST /api/v1/auth/login`.
2. Send the returned access token as `Authorization: Bearer <token>`.
3. Submit and manage personal reports through `/api/v1/reports`.
4. An administrator reviews reports and updates status using `PATCH /api/v1/reports/:id/status`.

See [API documentation](docs/API.md), the [OpenAPI specification](docs/openapi.yaml), and the [data model](docs/DATA_MODEL.md) for request shapes, access rules, and MongoDB collections.
See the [project execution report](PROJECT_EXECUTION_REPORT.md) for the implementation walkthrough, code screenshots, verification evidence, and learning summary.

## Request lifecycle and structure

Requests pass through Helmet, request logging and JSON parsing, then route-level validation and authentication/authorization. Route handlers call services for business rules and Mongoose models for MongoDB persistence. A centralized error handler returns consistent errors without exposing stack traces or database details.

```text
src/
  config/       Environment validation and MongoDB connection
  errors/       Application error type
  middleware/   Authentication, roles, request validation and error handling
  models/       Mongoose User and Report schemas
  routes/       Authentication, profile and report endpoints
  services/     Authentication and report business logic
  validation/   Zod request schemas
scripts/        Initial administrator setup
test/           Automated API and domain tests
docs/           API, OpenAPI and data-model documentation
```

## Security notes

- Passwords are hashed with bcrypt and never returned by the API.
- Public registration always assigns the `user` role; it rejects client-supplied role fields.
- Protected routes validate JWT signatures and reload the user's current role from MongoDB.
- Report reads are scoped to the authenticated owner. Admin-only actions have a separate role check.
- Request bodies are validated, limited to 10 KB, and unknown fields are rejected.
- Authentication endpoints are rate limited. Helmet sets standard security headers.
- Request logs contain the method and path only, not request bodies, tokens, or query-string values.
- Use HTTPS and a managed secrets store in production. Do not commit `.env` or real credentials.

## Deployment and operations

Set production `NODE_ENV`, `PORT`, `MONGODB_URI`, and a strong `JWT_SECRET` in the hosting platform's secret configuration. Restrict database network access, enable TLS, configure backups, monitor the health endpoint, and deploy behind HTTPS. No production host, frontend, email provider, or GitHub remote was provided, so this project has not been deployed or published.

## Learning notes

The design follows the workflow guide: requirements and assumptions are written down first; entities, ownership and status lifecycle are modeled next; the API contract precedes route implementation; and validation, authorization, tests, and documentation are included in the implementation. The JSON files and attendance endpoints from the original exercise are not used by this API.
