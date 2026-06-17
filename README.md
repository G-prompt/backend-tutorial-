# backend_tutorial

Basic signup/login backend using Postgres, bcrypt and JWT.

Setup

1. Copy `.env.sample` to `.env` and set `DATABASE_URL` and `JWT_SECRET`.
2. Install dependencies:

```bash
npm install
```

3. Create users table:

```bash
npm run init-db
```

4. Start server:

```bash
npm run dev
```

Endpoints

- `POST /api/auth/signup` { username, email, password }
- `POST /api/auth/login` { email, password }
