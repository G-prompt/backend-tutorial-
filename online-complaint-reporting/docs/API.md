# REST API

Base URL: `http://localhost:3000/api/v1`

All responses use JSON. Successful responses have `{ "success": true, "data": ... }`. Errors have `{ "success": false, "error": { "code": "...", "message": "...", "details": [] } }`; `details` appears on validation errors. Dates use `YYYY-MM-DD` for incident dates and ISO 8601 timestamps for audit fields.

## Authentication

### `POST /auth/register`

Creates a reporter account. Extra fields (including `role`) are rejected.

```json
{
  "name": "Alex Reporter",
  "email": "alex@example.com",
  "password": "a-unique-password"
}
```

Returns `201` with a safe user object. Passwords must be 8-72 bytes.

### `POST /auth/login`

Request: `{ "email": "alex@example.com", "password": "a-unique-password" }`

Returns `200` with `{ "user": { "id", "name", "email", "role", "createdAt" }, "accessToken": "..." }`. Invalid credentials return a generic `401`. Include the token in subsequent protected requests:

```http
Authorization: Bearer <accessToken>
```

Authentication endpoints allow at most 20 requests per 15-minute window per client.

### `GET /users/me`

Requires authentication. Returns the current account without its password hash.

## Reports

All report endpoints require a bearer token. Report creation requires:

```json
{
  "title": "Broken security light",
  "description": "The security light by the west entrance has not worked since yesterday.",
  "category": "safety",
  "location": "West entrance",
  "incidentDate": "2026-12-20"
}
```

| Method and path | Access | Purpose | Success |
| --- | --- | --- | --- |
| `POST /reports` | Reporter | Submit a report; owner is taken from the token | `201` |
| `GET /reports?page=1&limit=20&status=submitted&category=safety` | Reporter or admin | List own reports, or all reports for admin; optional filters | `200` |
| `GET /reports/:id` | Owner or admin | Retrieve a report; other users receive `404` | `200` |
| `PATCH /reports/:id` | Owner | Edit allowed report fields while status is `submitted` | `200` |
| `PATCH /reports/:id/status` | Admin | Move a report through the review lifecycle | `200` |

Pagination defaults to page 1 and 20 reports, with a maximum page size of 100. The list response includes `reports` and `{ "page", "limit", "total", "totalPages" }`.

An owner may edit `title`, `description`, `category`, `location`, and/or `incidentDate`. At least one field is required. Owner edits are rejected with `409 REPORT_LOCKED` after review starts.

Admin status request:

```json
{
  "status": "in_review",
  "adminNote": "The report has been assigned for follow-up."
}
```

Allowed transitions are `submitted -> in_review`, `submitted -> rejected`, `in_review -> resolved`, and `in_review -> rejected`. Status changes append a history entry. Invalid transitions return `409 INVALID_STATUS_TRANSITION`.

## Health and common errors

- `GET /api/v1/health` returns `200` when MongoDB is connected and `503` otherwise.
- `400 VALIDATION_ERROR`: invalid or unexpected request fields.
- `401 UNAUTHORIZED`: missing or invalid token / login credentials.
- `403 FORBIDDEN`: authenticated user lacks the required role.
- `404 NOT_FOUND`: route or visible report does not exist.
- `409 CONFLICT`, `REPORT_LOCKED`, or `INVALID_STATUS_TRANSITION`: duplicate account, an already-reviewed report, or an invalid status change.
- `413 PAYLOAD_TOO_LARGE`: JSON body exceeds 10 KB.
- `429 RATE_LIMITED`: authentication rate limit exceeded.
- `500 INTERNAL_SERVER_ERROR`: unexpected server error; internal details are not returned.

No endpoint accepts a `userId` to determine report ownership. It is always derived from the authenticated account.
