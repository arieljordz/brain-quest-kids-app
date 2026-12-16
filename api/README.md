# BrainQuest Kids: API

Node.js · Express 5 · MongoDB Atlas via Mongoose 9 · Zod validation · Jest + Supertest

## First-time setup

1. **Create a free MongoDB Atlas cluster** at [cloud.mongodb.com](https://cloud.mongodb.com) (the free M0 tier is enough).
   - *Database Access*: add a database user with a password.
   - *Network Access*: add your current IP address.
   - *Connect → Drivers*: copy the connection string.
2. **Create `api/.env`** from the example and fill it in:
   ```powershell
   cd api
   copy .env.example .env
   ```
   - `MONGODB_URI`: the connection string, with your password and a database name (e.g. `brainquest-dev`) before the `?`.
   - `JWT_SECRET`: generate one with
     `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`
3. **Install and start:**
   ```powershell
   npm install
   npm run dev
   ```
4. Open [http://localhost:4000/health](http://localhost:4000/health). You should see `"status":"ok","db":"connected"`.

**Never commit `api/.env`** or paste the connection string anywhere public: it contains your database password.

### Reaching the API from your phone

The API listens on all network interfaces, so a phone on the same Wi-Fi can reach it at `http://<your PC's IP>:4000`. Find the IP with `ipconfig` (the "IPv4 Address" of your Wi-Fi adapter), then set `EXPO_PUBLIC_API_URL=http://<that IP>:4000/api/v1` in `app/.env`. Windows may ask to allow Node.js through the firewall the first time; allow it on **private** networks only.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start and restart on file changes |
| `npm start` | Start (production) |
| `npm test` | Run all tests against an in-memory MongoDB |
| `npm run lint` | ESLint |
| `npm run format` | Format with Prettier |

### Test database

The tests start a temporary MongoDB **8.0.40**, pinned in `package.json` (`config.mongodbMemoryServer.version`) to match Atlas. The first run downloads it (about 100 MB, cached in your user folder afterwards). Don't raise it without checking: MongoDB 8.3 won't start on Windows 10.

## Endpoints

| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | `200 {"status":"ok","db":"connected"}`, or `503` with `"degraded"` when the database is unreachable |
| GET | `/api/v1` | API name and version |
| POST | `/api/v1/auth/register` | Create a parent account → `201 { parent, accessToken, refreshToken }`; `409 CONFLICT` if the email is taken |
| POST | `/api/v1/auth/login` | → `{ parent, accessToken, refreshToken }`; the same `401` for an unknown email and a wrong password |
| POST | `/api/v1/auth/refresh` | `{ refreshToken }` → a new pair (the old refresh token stops working) |
| POST | `/api/v1/auth/logout` | 🔒 `{ refreshToken }` → `204`, ends that session |
| GET | `/api/v1/me` | 🔒 → `{ parent }` |

🔒 = needs `Authorization: Bearer <accessToken>`. An expired access token gives `401 TOKEN_EXPIRED` (refresh and retry); anything else gives `401 UNAUTHENTICATED` (log in again).

**Sessions:** access tokens last 15 minutes; refresh tokens last 30 days, are stored only as SHA-256 hashes and are replaced on every refresh. Reusing a refresh token that was already replaced ends *all* of that parent's sessions, because it may have been stolen. **Sign-up and login** are limited to 10 requests per 15 minutes per IP and per email.

All other endpoints come in later phases (see [docs/SRS.md §7](../docs/SRS.md)).

## Conventions

- **Errors** always use the shape `{ "error": { "code", "message", "details"? } }` (SRS §7.1). Throw an `ApiError` (`src/utils/ApiError.js`) and the error handler does the rest. Unexpected errors become a generic `500 INTERNAL`.
- **Validation**: wrap routes with `validate({ params, query, body })` using `.strict()` zod schemas, so unknown fields are rejected (`src/middleware/validate.js`).
- **Logging**: one JSON line per request with method, path, status, duration and request ID. **Never log bodies, names, emails, tokens or connection strings** (SRS §9.2). A test checks this.
- **Every response** has an `X-Request-Id` header for matching bug reports to logs.
- `/api/v1` is rate limited (300 requests / 15 minutes per IP by default); `/health` is not.

## Folder layout

```
api/
  src/
    server.js         Starts everything: config → database → listen
    app.js            Builds the Express app (used directly by tests)
    config/           Environment config (zod-checked) and MongoDB connection
    routes/           URL → controller wiring, under /api/v1
    controllers/      Request handlers
    services/         Business logic (auth, tokens)
    models/           Mongoose models (Parent, RefreshToken)
    validators/       zod request schemas
    middleware/       Errors, 404, validation, auth, rate limiting, request IDs/logging
    utils/            ApiError, logger, common-password list
  tests/              Jest + Supertest tests, helpers for the in-memory database
```
