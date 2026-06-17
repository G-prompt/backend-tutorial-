# Authentication Layer Architecture

## Overview
Simple, modular authentication system with JWT tokens and password hashing.

## Components

### 1. Authentication Controller
- Handles login and registration endpoints
- Validates credentials and issues tokens
- Manages password reset requests

### 2. JWT Token Service
- Generates access tokens (short-lived: 15 min)
- Generates refresh tokens (long-lived: 7 days)
- Validates and decodes tokens
- Handles token expiration and renewal

### 3. Password Service
- Hashes passwords using bcrypt
- Compares plain text with hashed passwords
- Enforces password strength requirements

### 4. Authentication Middleware
- Validates JWT tokens on protected routes
- Extracts user identity from token claims
- Handles unauthorized access (403, 401 errors)
- Attaches user context to request

### 5. User Repository
- Manages user database operations
- Queries by email/username
- Creates and updates user records
- Handles user profile data

## Flow

```
Client Request
    ↓
[Login/Register Endpoint]
    ↓
[Validate Input] → User Repository
    ↓
[Hash Password / Verify Password]
    ↓
[Generate Tokens] → JWT Service
    ↓
Return Access & Refresh Tokens
    ↓
Protected Routes → Auth Middleware → Verify Token → Proceed
```

## Security Measures
- Passwords hashed with bcrypt (salt rounds: 10)
- JWT signed with secret key
- Refresh tokens stored in HTTP-only cookies
- Token expiration enforcement
- CORS enabled for specified origins
- Rate limiting on auth endpoints

## Environment Variables
- `JWT_SECRET`: Secret key for signing tokens
- `JWT_EXPIRY`: Access token expiration time
- `REFRESH_TOKEN_EXPIRY`: Refresh token expiration time
- `BCRYPT_ROUNDS`: Salt rounds for hashing