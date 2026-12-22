# MongoDB Data Model

The API stores data in MongoDB using Mongoose. MongoDB identifiers are ObjectIds. Mongoose adds `createdAt` and `updatedAt` timestamps to both collections.

## `users`

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `_id` | ObjectId | Yes | MongoDB identifier |
| `name` | String | Yes | Trimmed, 2-80 characters |
| `email` | String | Yes | Trimmed, lowercase, unique, valid email |
| `passwordHash` | String | Yes | bcrypt hash; excluded from query results by default |
| `role` | String | Yes | `user` or `admin`; public registration can only create `user` |
| `createdAt`, `updatedAt` | Date | Yes | Set by Mongoose |

## `reports`

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `_id` | ObjectId | Yes | MongoDB identifier |
| `title` | String | Yes | 5-120 characters |
| `description` | String | Yes | 10-5000 characters; may contain sensitive information |
| `category` | String | Yes | `safety`, `harassment`, `theft`, `property_damage`, or `other` |
| `location` | String | No | Up to 200 characters |
| `incidentDate` | Date | Yes | Incident date stored as UTC midnight |
| `status` | String | Yes | `submitted`, `in_review`, `resolved`, or `rejected` |
| `submittedBy` | ObjectId reference to `users` | Yes | Immutable owner; used to scope reporter access |
| `reviewedBy` | ObjectId reference to `users` | No | Administrator who last changed status |
| `adminNote` | String | No | Administrator-only review note, up to 2000 characters |
| `statusHistory` | Array | Yes | Status, actor, timestamp and optional note for each transition |
| `createdAt`, `updatedAt` | Date | Yes | Set by Mongoose |

## Relationships and access boundaries

- One user can submit many reports (one-to-many).
- Every report has one immutable `submittedBy` reference.
- A regular user can list and retrieve only reports they submitted.
- Administrators can list and retrieve all reports, including reporter contact details.
- Report IDs are not authorization: each read query applies the owner filter unless the authenticated role is `admin`.
- Report status changes are recorded in `statusHistory`; records are not deleted by this API.

## Indexes

The report collection indexes `(submittedBy, createdAt)`, `(status, createdAt)`, and `(category, createdAt)` for common ownership and filtering queries. The unique email index prevents duplicate accounts.

## Status lifecycle

```text
submitted -> in_review -> resolved
     |           |
     v           v
   rejected    rejected
```

Only administrators can change a status. A `resolved` or `rejected` report cannot be reopened through this release's API.
