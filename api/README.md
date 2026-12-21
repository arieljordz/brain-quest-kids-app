# BrainQuest Kids: API

Node.js · Express 5 · MongoDB Atlas via Mongoose 9 · Zod validation · Jest + Supertest

The API receives **anonymous play results** from the game: a random install ID, finished lessons, level, quests, badges and the app version. Never a name, avatar, email or account (there are none). The game never waits for it: the phone keeps all progress and sends results when it can. It also serves the group numbers the game shows and the owner's password-protected dashboard (Phase 6.0b).

## First-time setup

1. **Create a free MongoDB Atlas cluster** at [cloud.mongodb.com](https://cloud.mongodb.com) (the free M0 tier is enough).
   - _Database Access_: add a database user with a password.
   - _Network Access_: add your current IP address.
   - _Connect → Drivers_: copy the connection string.
2. **Create `api/.env`** from the example and fill it in:
   ```powershell
   cd api
   copy .env.example .env
   ```
   - `MONGODB_URI`: the connection string, with your password and a database name (e.g. `brainquest-dev`) before the `?`.
3. **Install and start:**
   ```powershell
   npm install
   npm run dev
   ```
4. Open [http://localhost:4000/health](http://localhost:4000/health). You should see `"status":"ok","db":"connected"`.

**Never commit `api/.env`** or paste the connection string anywhere public: it contains your database password.

### Staging on Render

The staging API runs on [Render](https://render.com)'s free tier, so the phone can reach it from anywhere. It is set up by [`render.yaml`](../render.yaml) and redeploys on every push to `main` that changes `api/`, `shared/` or `content/`.

1. **Atlas → Network Access → Add IP Address → Allow access from anywhere** (`0.0.0.0/0`). Render has no fixed IP; the database user's password protects the data.
2. **Render → New → Blueprint**, connect your GitHub account and pick this repo. Render reads `render.yaml` and asks for `MONGODB_URI`: paste the same Atlas connection string as in `api/.env`. Staging shares the dev database.

   A plain **Web Service** (not a Blueprint) doesn't read `render.yaml`: set Root Directory `api`, Build Command `npm ci --omit=dev`, Start Command `node src/server.js`, Health Check Path `/health`, and the environment variables `NODE_VERSION=22.18.0`, `NODE_ENV=production`, `TRUST_PROXY=1` and `MONGODB_URI` yourself. Otherwise Render runs `yarn build` (which doesn't exist) on the newest Node.

3. Wait for the deploy, then open `https://<service>.onrender.com/health`: `"db":"connected"`.
4. In `app/.env`, set `EXPO_PUBLIC_API_URL=https://<service>.onrender.com/api/v1` and restart Expo with `npx expo start -c`.

The free tier sleeps after 15 minutes without requests; the first request after that takes about a minute while it wakes. The app waits up to 15 seconds per request and tries unsent results again later, so nothing is lost and play never waits.

### Reaching the API from your phone

The API listens on all network interfaces, so a phone on the same Wi-Fi can reach it at `http://<your PC's IP>:4000`. Find the IP with `ipconfig` (the "IPv4 Address" of your Wi-Fi adapter), then set `EXPO_PUBLIC_API_URL=http://<that IP>:4000/api/v1` in `app/.env`. Windows may ask to allow Node.js through the firewall the first time; allow it on **private** networks only.

## Scripts

| Command          | What it does                               |
| ---------------- | ------------------------------------------ |
| `npm run dev`    | Start and restart on file changes          |
| `npm start`      | Start (production)                         |
| `npm test`       | Run all tests against an in-memory MongoDB |
| `npm run lint`   | ESLint                                     |
| `npm run format` | Format with Prettier                       |
| `npm run content -- <command>` | Content releases in Atlas: `status`, `publish [--dry-run] [--note "..."]`, `rollback <release>`, `pull` (below) |

### Test database

The tests start a temporary MongoDB **8.0.40**, pinned in `package.json` (`config.mongodbMemoryServer.version`) to match Atlas. The first run downloads it (about 100 MB, cached in your user folder afterwards). Don't raise it without checking: MongoDB 8.3 won't start on Windows 10.

## Endpoints

| Method | Path                                         | Purpose                                                                                                                                                                                                                                                         |
| ------ | -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/health`                                    | `200 {"status":"ok","db":"connected"}`, or `503` with `"degraded"` when the database is unreachable                                                                                                                                                             |
| GET    | `/dashboard/questions`                       | The content editor: change, check, preview, publish and roll back questions, worlds, quests, badges and skill names, behind the same password (below) |
| GET    | `/dashboard`                                 | The owner's dashboard: one HTML page, behind the browser's password box (below)                                                                                                                                                                                 |
| GET    | `/api/v1/stats`                              | Group numbers: `{ minimum: 10, worlds: { numeria: 312 }, lessons: { "numeria.l01": 298 }, updatedAt }`. Only counts of 10 or more installs are sent; worked out at most every 10 minutes                                                                        |
| GET    | `/api/v1/content?format=1&since=<release>`   | The lessons changed after the phone's release: `{ release, lessons }`. Only the format and release are accepted (SRS §7.6) |
| GET    | `/api/v1`                                    | API name and version                                                                                                                                                                                                                                            |
| POST   | `/api/v1/installs/:installId/lesson-results` | A finished lesson `{ clientResultId, lessonId, contentVersion, appVersion, startedAt, finishedAt, localDate, activities, level, quests, badges }` → `201 { saved: true }`; the same `clientResultId` sent again changes nothing and gets `200 { saved: false }` |

**Checks** (SRS §7.3): `installId` must be a random version 4 UUID. The lesson must exist in the content and its world be open, the activities must match the lesson's in order, a correct answer needs its tries (1–3), and `finishedAt` can't be in the future or over 90 days ago. The server works out the stars itself. Unknown fields are refused, so a name or avatar can't be stored by mistake. Quests and badges are kept only if they exist in the content; the level only goes up.

**Stored** in two collections: `installs` (one per install: first and last played, app version, level, best stars and completions per lesson, quests, badges) and `lessonresults` (one per finished lesson). Each install counts once per crystal, however often it replays.

**Rate limits:** 300 requests per 15 minutes per network (IP) on `/api/v1`, and 60 lesson results per 15 minutes per install.

**Clean-up:** an install not played for 12 months is deleted with its lesson results, when the server starts and then daily. Its counts go into the `totals` collection first, so group numbers and the dashboard never drop.

## Content releases (Phases 6.7a–6.7c)

All game content lives in the `contentreleases` collection: lessons, worlds, quest lists, badges, skill names and avatars. Each release holds only what it changed (release 1 held every lesson, release 5 the rest). The server loads them into memory before it starts and looks for a newer release at most every 30 seconds. Anything not published yet comes from the content folder (`CONTENT_DIR`, or the repo's `content/`), which on Render holds only `manifest.json` (the world order). Tests use `content/sample/`.

- `npm run content -- status`: the release phones get, its totals and the last 10 releases.
- `npm run content -- pull`: writes everything published into `content/` (only files that differ). Do this before you edit.
- `npm run content -- publish`: runs the content checks, then publishes whatever in `content/` differs from Atlas as a new release. `--dry-run` only lists it; `--note` adds a note.
- `npm run content -- rollback <release>`: a new release that brings everything back to how it was in `<release>`, then pulls it into `content/`.

Publish, roll back and pull write `content/release.json` and rebuild the app's pack index. Nothing to commit: git ignores the content files. Quests and badges keep their IDs (edit them; don't add or remove), and a world keeps its lessons: phones refuse a download that changes those, since that needs a new app build.

## The content editor (Phases 6.7b, 6.7d)

Open **Edit questions** on the dashboard, or `/dashboard/questions`. It uses the dashboard's password and works on a computer or tablet.

1. Pick a world and a lesson. Each question is shown as the child sees it, with its right answer.
2. **Edit (a fix)** for a typo, clearer words or a better hint: the question keeps its number. **Replace with a new question** (any type) for a really different one: it gets a new number, so the dashboard counts it apart. The lesson's title and goal are at the top.
3. **Preview** shows the question; **Save draft** runs every content check (also Hearthvale's avoided words) and refuses to save until they pass. Phones never see drafts. **Discard** puts back what phones have.
4. Each world also has a **World** page (name, description, guide name and description, the two colors, the names of its grade paths) and a **Quests** page (each quest's title, story, the words when it's done, its goal number and XP). Under **For every world**: **Badges** (name, description, how to earn it, emoji, the number in its rule) and **Skill names** (rename one, or add a new skill so a question can use its tag). IDs, the kind of goal or rule, which lessons a world has and where they sit on the map can't change there, so what a child has earned stays earned. Avatars have no page: the app has its own list.
5. **Review and publish** lists every draft (lessons and pages) and sends them all to phones as one release. **History** lists every release, and **Roll back** brings everything back to an earlier one, as a new release.

The editor changes Atlas only. App builds download the published content, so there is nothing to copy back. Before editing files in `content/`, run `npm run content -- pull`: `npm run content -- publish` refuses to run until you have, so it never undoes the editor's changes.

## The owner's dashboard

1. Choose a password of at least 12 characters (e.g. `node -e "console.log(require('crypto').randomBytes(12).toString('hex'))"`).
2. Locally, put it in `api/.env` as `DASHBOARD_PASSWORD`. On Render: **your service → Environment → Add Environment Variable**, key `DASHBOARD_PASSWORD`. Render restarts the API.
3. Open `/dashboard` (e.g. `https://<service>.onrender.com/dashboard`). The browser asks for a user name and password: any user name, and your password. Close the browser to sign out.

Without `DASHBOARD_PASSWORD` the dashboard is off (404). After 10 wrong passwords in 15 minutes from one network, it answers 429 for a while. The page shows counts and averages only, never anything about one install.

## Conventions

- **Errors** always use the shape `{ "error": { "code", "message", "details"? } }` (SRS §7.1). Throw an `ApiError` (`src/utils/ApiError.js`) and the error handler does the rest. Unexpected errors become a generic `500 INTERNAL`.
- **Validation**: wrap routes with `validate({ params, query, body })` using `.strict()` zod schemas, so unknown fields are rejected (`src/middleware/validate.js`).
- **Logging**: one JSON line per request with method, path (install IDs masked), status, duration and request ID. **Never log bodies, names, install IDs or connection strings** (SRS §9.2). A test checks this.
- **Every response** has an `X-Request-Id` header for matching bug reports to logs.
- `/api/v1` is rate limited (see above); `/health` is not.

## Folder layout

```
api/
  src/
    server.js         Starts everything: config → database → listen
    app.js            Builds the Express app (used directly by tests)
    config/           Environment config (zod-checked), MongoDB connection, content packs
    routes/           URL → controller wiring, under /api/v1
    controllers/      Request handlers
    services/         Business logic (lesson results, group numbers, dashboard numbers, clean-up)
    models/           Mongoose models (Install, LessonResult, Total)
    views/            The dashboard and question editor pages
    validators/       zod request schemas
    middleware/       Errors, 404, validation, rate limiting, request IDs/logging
    utils/            ApiError, logger
  tests/              Jest + Supertest tests, helpers for the in-memory database
```
