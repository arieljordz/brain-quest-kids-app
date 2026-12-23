# BrainQuest Kids: Software Requirements Specification

**Version:** 2.0 · **Status:** ✅ Approved (2026-12-17), simplified 2026-12-19 (Phase 6.0a) · **Scope:** the game as built, plus Stages 5–6 of the [roadmap](ROADMAP.md)
**Based on:** [GDD v1.1](GDD.md)

Decisions made during review are recorded in [section 11](#11-decisions-log). Update this document and the log whenever a requirement changes.

---

## 1. System overview

```mermaid
flowchart LR
    subgraph Phone["Mobile app (Expo)"]
        UI[Screens] --> Stores[Zustand stores]
        Stores --> Local[(SQLite on the phone<br/>progress, player, settings,<br/>results queue)]
        Content1[Bundled content packs]
        Stores --> Queue[Upload queue]
    end
    subgraph Server["API (Express)"]
        Routes --> Services
        Services --> DB[(MongoDB Atlas)]
        Content2[Same content packs<br/>loaded at startup]
        Services --> Content2
    end
    Queue -- "HTTPS / JSON<br/>anonymous results" --> Routes
```

| Part | Responsibility |
|---|---|
| **Mobile app** | All UI and gameplay. Plays content from packs bundled in the app. Keeps the player's progress on the phone and works fully offline. Sends anonymous play results to the API in the background. |
| **API** | Receives anonymous play results and re-checks each one against the content packs, for the owner's statistics. From Phase 6.0b: the owner's dashboard and the group numbers players see. Never needed to play. |
| **Content packs** (`content/`) | Worlds, lessons, activities, quests and achievements as JSON. The same files are bundled into the app and loaded by the API. |

### Source of truth

| Data | Source of truth | Why |
|---|---|---|
| Learning content: lessons, worlds, quests, badges, skills, avatars | **MongoDB Atlas** (`contentreleases`, Phases 6.7a–6.7c), the only copy anyone edits; every app build downloads it from the API and builds it in, and git keeps only the schemas, checker, `manifest.json`, word rules and a test sample | Content can change without a new app build |
| Learning content: worlds, maps, quests, badges, skill names | `content/` in the repo | Versioned with the code |
| The player's name, avatar, XP, stars, quests, badges, settings | **The phone** | One player per phone, no accounts; play must never wait for a server |
| Play statistics across all phones | **Server** (a copy, anonymous) | The owner's dashboard and the group numbers (6.0b) |

The app works out rewards with the game-rule functions in **`shared/`**, a small plain-JavaScript package with no dependencies (stars, rewards, level curve, unlocks, quest and achievement checks). The API uses the same package to work out the stars of each result it receives.

---

## 2. Users

| Who | How they get in | Can do |
|---|---|---|
| **Player** | Opens the app: no sign-up or log-in | Play, view quests and trophies, change their name, avatar, music and sounds in Settings |
| **Owner** | Password-protected `/dashboard` web page on the API (Phase 6.0b) | See anonymous statistics across all phones; change, publish and roll back questions (Phase 6.7b) |

There is one player per phone. There are no parent accounts, child profiles or parental gate (GDD decision 10).

---

## 3. Screens

### 3.1 Screen list

| ID | Screen | Description | Built in |
|---|---|---|---|
| G1 | World select | The first screen: every world's card with progress (stars / crystals lit, one line per path); Quests, Trophies and Settings buttons; HUD at top | 3.1, 6.0a, 6.3a |
| G2 | World map | Scrollable map of crystal nodes; avatar on current node; quest giver; HUD. A world with more than one path shows a tab per path (Grades 1–2, Grades 3–4, Grades 5–6; three tabs use a smaller label, Phase 6.5a); the guide gives the open tab's quests | 3.1, 6.3a |
| G3 | Lesson intro | Guide character, lesson goal (read aloud), "Start" | 2.3 |
| G4 | Activity player | One activity at a time, progress bar, 🔊 read-aloud, hint from Pip, exit button | 2.1–2.3 |
| G5 | Lesson results | Stars, correct count, guide message | 2.3 |
| G6 | Rewards | XP bar fill, quest, badge and level-up celebrations | 2.4 |
| G7 | Quest log | Active and completed quests with progress bars | 3.2 |
| G10 | Trophy room | Unlocked badges and locked silhouettes with hints | 4.3 |
| G11 | Settings | The player's name and avatar; music and sound effect switches | 4.5, 6.0a |
| D1 | Activity playground | Development builds only: play any activity or lesson by ID | 2.1 |

**Overlays (modals):** exit-lesson confirmation · quest complete · achievement unlocked · level-up · break nudge (after ~20 min of play).

### 3.2 Navigation map

```mermaid
flowchart TD
    G1[G1 World select] --> G2[G2 World map]
    G2 --> G3[G3 Lesson intro] --> G4[G4 Activity player] --> G5[G5 Results] --> G6[G6 Rewards] --> G2
    G1 & G2 --> G7[G7 Quest log]
    G1 & G2 --> G10[G10 Trophy room]
    G1 --> G11[G11 Settings]
```

**Back button (Phase 6.6):** G2, G7, G10 and G11 show a round ← at the left of the HUD. It goes back one screen (`router.back()`), or to G1 when there is no screen to go back to. G1 has none, and G3–G6 have no HUD (G3 has its own **Back**, G4 its exit button). The phone's own Back button and swipe work as before.

**HUD (Phase 6.8):** the status bar icons are light on the screens with the HUD and dark on the others. The star total counts up once, on the first HUD screen shown after new stars are earned.

**World scenery (Phase 6.9a):** G1's card and G2's map draw a world listed in `app/src/scenery/index.js` as a real place; other worlds keep the plain card and map. Scenery is decoration: screen readers skip it and taps pass through it.

### 3.3 Expo Router layout

Routes live in `app/src/app/` (Expo Router's `src/` layout); other app code sits next to it in `app/src/`.

```
app/src/app/
  _layout.js              root: providers; waits for the player's data, then shows the app
  index.js                redirects to /worlds
  (child)/_layout.js      the game: shows the HUD (a route group, not part of the URL)
  (child)/worlds.js       G1
  (child)/map/[worldId].js                  G2
  (child)/lesson/[lessonId]/index.js        G3
  (child)/lesson/[lessonId]/play.js         G4
  (child)/lesson/[lessonId]/results.js      G5
  (child)/lesson/[lessonId]/rewards.js      G6
  (child)/quests.js  trophies.js  settings.js
  dev/playground.js       D1 (only in development builds)
```

---

## 4. Content identifiers

Play results store **string IDs** that point into the content (lessons, quests, badges). IDs never change once released.

| Thing | ID format | Example |
|---|---|---|
| World | `<world>` | `numeria` |
| Path | `grades-<a>-<b>` (the first path, `lessons` in `world.json`, is `main`) | `grades-3-4` |
| Lesson | `<world>.l<nn>` (l01–l10 grades 1–2, l11–l20 grades 3–4) | `numeria.l04` |
| Activity | `<lesson>.a<nn>` | `numeria.l04.a07` |
| Quest | `<world>.q<n>` | `letterwood.q2` |
| Achievement | `ach.<slug>` | `ach.first-light` |
| Avatar | `avatar.<slug>` | `avatar.kid-1`, `avatar.fox` |
| Skill tag | `<subject>.<skill>` | `math.addition-10` |

The exact JSON format is defined in Phase 0.3 (`content/schema/`). From Phase 6.3a a world can list more paths in `paths`; quests and the `world_completed` badge rule take an optional `pathId`, and count the first path when it is missing. Lesson and quest IDs stay unique across a world's paths, so stored results need no path.

---

## 5. Data model (MongoDB)

Anonymous play results only. Nothing in the database says who plays: no name, avatar, email, account or device details. Both collections have `_id`, `createdAt` and `updatedAt`.

### 5.1 `installs` (one per copy of the game)

| Field | Type | Notes |
|---|---|---|
| installId | String | A random version 4 UUID the app makes on first launch. Unique |
| firstSeenAt / lastPlayedAt | Date | From the results' `finishedAt` |
| appVersion | String | The latest version seen |
| level | Number | The highest level reported |
| lessons | [Object] | `{ lessonId, bestStars, completions, firstCompletedAt }`, one entry per lesson finished: **each install counts once per crystal** |
| quests | [String] | Quest IDs done, only ones that exist in the content |
| badges | [String] | Achievement IDs unlocked, only ones that exist in the content |

**Indexes:** `installId` unique; `lastPlayedAt` (for the 12-month clean-up, 6.0b); `lessons.lessonId` (crystal counts).

### 5.2 `lessonresults` (one per finished lesson run)

| Field | Type | Notes |
|---|---|---|
| installId | String | |
| clientResultId | String | UUID made by the app; **idempotency key** |
| lessonId / worldId | String | e.g. `numeria.l04` / `numeria` |
| contentVersion / appVersion | String | |
| startedAt / finishedAt | Date | From the phone |
| localDate | String | The phone's date `YYYY-MM-DD`, for lessons per day |
| durationMs | Number | Play time, each activity capped at 5 min |
| activities | [Object] | `{ activityId, correct, tries: 0–3, hintUsed, revealed, skipped, timeMs }`, for the hardest activities |
| firstTryCorrect | Number | Computed by the server |
| stars | Number | 1–3, computed by the server |

**Indexes:** `{ installId, clientResultId }` unique; `{ lessonId, finishedAt: -1 }`; `finishedAt`.

### 5.3 `totals` (kept from deleted installs)

| Field | Type | Notes |
|---|---|---|
| key | String | Unique. `all`, `world:<id>`, `lesson:<id>`, `quest:<id>` or `badge:<id>` |
| installs | Number | Deleted installs that explored the world, lit the crystal, finished the quest or won the badge (`all`: every deleted install) |
| completions / stars | Number | Lessons finished and sum of best stars (`all` and `lesson:` keys) |

**Retention (Phase 6.0b):** an install not played for 12 months is deleted with its results, once at server start and then daily. In the same transaction its counts are added to `totals`, so group numbers and the dashboard's totals never drop. Nothing in `totals` belongs to one install.

### 5.4 `contentreleases` (one per published release of content, Phases 6.7a–6.7c)

| Field | Type | Notes |
|---|---|---|
| version | Number | Unique, 1, 2, 3… |
| source | String | `import` (the first load), `publish` (changed lessons) or `rollback` (back to an earlier release) |
| note | String | Optional, up to 200 characters |
| lessons | Array | `{ lessonId, worldId, format, lesson }` for each lesson the release changed; `lesson` is the lesson exactly as in `content/` |
| documents | Array | `{ key, format, data }` for each other file the release changed (Phase 6.7c): `achievements`, `skills`, `avatars`, `world:<worldId>`, `quests:<worldId>`; `data` is the file's JSON |
| createdAt | Date | When it was published |

Release 1 holds every lesson; each later release only what it changed (release 5 added the worlds, quests, badges, skills and avatars). A lesson's or document's published version is the one in the newest release that has it, so the history is never rewritten and a roll back is a new release. `format` is the content format (`shared/content.js`): lessons are format 1, documents format 2. Nothing here is about players.

### 5.5 `contentdrafts` (one per lesson changed in the question editor, Phase 6.7b)

| Field | Type | Notes |
|---|---|---|
| lessonId | String | Unique |
| worldId | String | |
| base | Number | The release the lesson was taken from, to warn when it was published again since |
| lesson | Object | The whole lesson as it would be published |
| updatedAt | Date | |

Phones never see drafts. Publishing turns every draft into one release (§5.4) and deletes them; a draft is only saved if it passes the content checks.

Unlocks are **not stored** anywhere: node N is unlocked if node N−1 has at least 1 star (GDD §7).

The collections of the account era (`parents`, `refreshtokens`, `childprofiles`, `playerstats`, `inventories`, `attempts`, `learningprogresses`, `questprogresses`, `achievements`) are no longer used. They were deleted from Atlas on 2026-12-19.

---

## 6. Device storage

Everything is kept in SQLite on the phone (`expo-sqlite`'s key-value store, under the Zustand stores). The web preview, used only in development, keeps it in the browser's localStorage.

| Key | Data | Phase |
|---|---|---|
| `bq.player` | Name (default "Quester"), avatar, install ID | 6.0a |
| `bq.progress` | XP, best stars and completions per lesson, quests, badges, days played, third-try answers, celebrated level, quests the guide has offered | 2.4, 6.0a |
| `bq.results` | Results waiting to be uploaded | 6.0a |
| `bq.settings` | Music and sound switches; the map tab last open per world | 4.5, 6.3a |
| `bq.stats` | The last group numbers from the server, and when they were fetched | 6.0b |
| `bq.content` | Lessons, worlds, quest lists and badges downloaded from the server since the release built into the app, that release number, and when the server was last asked | 6.7a, 6.7c |
| (memory) | The lesson being played; the break-nudge timer | 2.3, 4.5 |
| (app bundle) | Content packs, read-only, downloaded from the API when the app is built, and the release they match (`content/release.json`) | 2.1, 6.7a, 6.7c |

**First launch of 6.0a:** data saved by earlier versions (in AsyncStorage) is cleared once, so everyone starts fresh.

**Upload.** After each lesson, the app adds the result to the queue and tries to send it. Unsent results are retried every 15 s (backing off to 10 minutes), when the app returns to the front, and after the next lesson. A result the server refuses (4xx other than 408 and 429) is dropped. The rewards screen never waits for the upload.

---

## 7. REST API

**Base URL:** `/api/v1` · **Format:** JSON · **Auth:** none for the game (the results are anonymous); the owner's dashboard has its own password (6.0b).

### 7.1 Conventions

- **Errors** always use this shape, with a stable `code` the app can switch on:
  ```json
  { "error": { "code": "VALIDATION_FAILED", "message": "Human-readable text", "details": [{ "field": "lessonId", "issue": "unknown lesson" }] } }
  ```
  Codes: `VALIDATION_FAILED` (400), `NOT_FOUND` (404), `PAYLOAD_TOO_LARGE` (413, body over 100 kB), `RATE_LIMITED` (429), `INTERNAL` (500).
- Every response carries an `X-Request-Id` header, which is also in the server log line for that request.
- Dates are ISO 8601 strings in UTC.
- Request bodies are validated (zod); unknown fields are rejected, so a name or avatar sent by mistake is refused.

### 7.2 Endpoints

| Method | Path | Purpose | Phase |
|---|---|---|---|
| GET | `/health` (outside `/api/v1`) | Status and DB connection | 1.1 |
| GET | `/` | API name and version | 1.1 |
| POST | `/installs/:installId/lesson-results` | Store a finished lesson (below) | 6.0a |
| GET | `/stats` | Group numbers for the game (§7.4) | 6.0b |
| GET | `/content?format=&since=` | Content changed since the phone's release (§7.6) | 6.7a, 6.7c |
| GET | `/dashboard` (outside `/api/v1`) | The owner's statistics page, password-protected (§7.5) | 6.0b |
| GET, POST | `/dashboard/questions/…` (outside `/api/v1`) | The owner's content editor, password-protected (§7.7) | 6.7b, 6.7d |

### 7.3 `POST /installs/:installId/lesson-results`

```json
// request
{ "clientResultId": "9b1c…", "lessonId": "numeria.l04", "contentVersion": "1.0.0", "appVersion": "1.0.0",
  "startedAt": "…", "finishedAt": "…", "localDate": "2027-01-15",
  "activities": [{ "activityId": "numeria.l04.a01", "correct": true, "tries": 1, "hintUsed": false, "timeMs": 8200 }],
  "level": 4, "quests": ["numeria.q1"], "badges": ["ach.first-light"] }
// 201 response (stored), or 200 when this result was already stored
{ "saved": true }
```

Server rules:
1. `installId` must be a random version 4 UUID.
2. If `clientResultId` already exists for this install, change nothing and answer `200 { "saved": false }` (**idempotent**). Two copies arriving at once are caught by the unique index.
3. Reject (`400 VALIDATION_FAILED`) unknown lessons, lessons of worlds not open yet (`WORLDS_NOT_OPEN`), and activity lists that don't match the lesson's activities in order. A correct activity needs `tries` (1–3); an activity the app couldn't show is sent as `{ activityId, skipped: true }` and counts neither way.
4. Compute `firstTryCorrect` and stars with the shared functions (GDD §6). Nothing the app says about stars is trusted.
5. In one transaction: insert the result and update the install: best stars and completions for the lesson (**once per crystal**), the highest level, quests and badges that exist in the content, the latest app version.
6. Accept results up to 90 days old (for offline play); reject `finishedAt` in the future.
7. **Rate limits:** 300 requests / 15 min per network (IP) on `/api/v1`, and 60 lesson results / 15 min per install. Counts are kept in server memory (one instance).

### 7.4 `GET /stats` (group numbers)

```json
{ "minimum": 10,
  "worlds": { "numeria": 312, "letterwood": 204 },
  "lessons": { "numeria.l01": 298, "numeria.l02": 251 },
  "updatedAt": "…" }
```
- A world counts installs that finished at least one of its lessons ("explore"); a lesson counts installs that finished it ("have lit this crystal"). Replays don't count again. Kept totals of deleted installs are included.
- **A count under 10 is never sent**, so a small number can't point at one child; the app checks again. The answer is worked out at most every 10 minutes and may be cached for 10.
- The app fetches it at start-up and when it comes back to the front, at most once an hour, and keeps the last answer in `bq.stats`. It shows the numbers on the world cards (G1) and lesson intros (G3); with no saved answer, nothing shows. Nothing is sent to get them.

### 7.5 `GET /dashboard` (owner)

- One HTML page made by the server, no JavaScript: totals (installs, active in 7 and 30 days, lessons finished, crystals lit), lessons finished per day for 30 days (by the phone's `localDate`), each world and lesson (players, finishes, average best stars, first-try accuracy, average minutes), the 10 hardest activities (lowest first-try accuracy, at least 5 answers), quests and badges per install count, app versions.
- **Sign-in:** HTTP Basic (the browser's password box) over HTTPS; any user name, the password is `DASHBOARD_PASSWORD` (at least 12 characters) in the server's environment, compared as SHA-256 hashes in constant time. Without it set, `/dashboard` is 404. Wrong passwords: 10 per 15 min per network, then 429. Answers `Cache-Control: no-store` and `X-Robots-Tag: noindex`.
- Shows counts and averages over installs only, never an install ID or anything about one install.

---

### 7.6 `GET /content` (content, Phases 6.7a–6.7c)

- Query: `format` (the content format the app understands: 1 for apps before 6.7c, 2 since) and `since` (the release the phone has). Nothing else is accepted: no install ID, nothing about the child.
- Answer: `{ release, lessons }` for format 1, `{ release, lessons, documents }` for format 2: the newest release number, every lesson changed after `since` in the newest version whose format is at most `format`, and (format 2) every document changed after `since`, as an object from key to data. A phone ahead of the server (the history was reset) gets everything. With nothing published: `{ release: 0, lessons: [] }` (and `documents: {}`).
- **Builds:** `content/scripts/fetch.js` asks for `format=2&since=0` from the API the app is built for and writes everything into `content/` (never from Atlas directly: no database password on a build machine). Expo's build servers run it before every build and stop the build if it fails; `npm start` keeps the last download when the API can't be reached.
- The server reads releases from Atlas into memory and checks for a newer one at most every 30 seconds, so a publish reaches phones within about half a minute.
- The app asks when it opens and when it comes back to the front 10 minutes or more after the last check, never waits for the answer, and plays what it has. It checks each lesson (a lesson it knows, a format it understands, a title, goal and 1–15 activities with the fields every screen needs) and keeps its own version of any it can't use. A world must keep its lessons and paths in order (text, colors and map spots may change); quests and badges must keep their IDs (text, goals, rules and XP may change). Skill names and avatars are not used by the app. A lesson being played keeps the version it started with. Saved content older than the app's built-in release is dropped.
- **Results:** a lesson result is accepted if its activities match the lesson in any published release or in `content/`, so a phone with an older version still counts. The dashboard shows each lesson's newest title and question text, and the release with its totals.
- **Publishing:** from the question editor (§7.7), or `npm run content` in `api/`, run by the owner with the database connection in `api/.env`: `status`, `publish` (runs the content checks, then publishes the lessons that differ from Atlas; refuses while Atlas is ahead of `content/`, so it never undoes the editor's changes), `rollback <release>` and `pull` (writes the published lessons into `content/`). Publish, roll back and pull also write `content/release.json`.

### 7.7 Content editor (owner, Phases 6.7b, 6.7d)

- Pages under `/dashboard/questions`: the worlds and their lessons; a lesson (title, goal, its questions as the child sees them); a question's form; **Review and publish**; **History**. Plain HTML forms, no JavaScript, like the dashboard.
- **Edit** a question for a fix: it keeps its ID. **Replace** it with a new one of any type: it gets the lesson's next unused ID (`aNN`), so results of the old and new question are never mixed. A lesson keeps its number of questions. Title and goal are editable; nothing else about a lesson.
- Every save runs the same checks as `npm run validate-content` (the schemas, the cross-file rules and each world's avoided words in `content/global/word-rules.json`) on all lessons with the change in place, and refuses to save while any fail. **Preview** shows the question without saving. Publishing checks everything again, sends all drafts as one release and deletes them. **History** lists every release; rolling back adds a release with the earlier lessons.
- **Security:** the dashboard password (§7.5) and its limit on wrong passwords. Because the browser sends that password with any request to the site, every form post must also come from the site itself (`Origin` and `Sec-Fetch-Site`) and carry a form token derived from the password; anything else gets 403. Forms are limited to 64 KB and 300 fields; only the fields a form has are read. Pages answer `Cache-Control: no-store`, `X-Robots-Tag: noindex` and `Referrer-Policy: same-origin`. Without `DASHBOARD_PASSWORD` the editor doesn't exist (404).
- **Worlds, quests, badges, skill names** (Phase 6.7d): a page per world (name, description, guide name and description, two colors, grade path names), per world's quests (title, story, words when done, goal number 1–100, XP 0–1000), for the badges (name, description, hint, emoji, rule number 1–1000) and for the skill names (rename, or add a tag and name; never remove). IDs, goal and rule types, a world's lessons and map spots never change there, so earned quests and badges stay earned and phones accept the download. Their drafts (`documentdrafts`: key, base release, data) are checked, reviewed, published and rolled back with the lesson drafts as one release. A world's avoided words also apply to its world text and quests. Avatars have no page (the app keeps its own list).
- **Copy in the repo:** the editor changes Atlas only; app builds download the published content (§7.6). Before editing files in `content/`, `npm run content -- pull`.

---

## 8. Security

- No accounts, passwords or tokens anywhere.
- The API only stores what passes the checks in §7.3, so fake uploads can't add impossible scores or unknown lessons, and can't count one install twice for a crystal.
- The owner's dashboard password lives in the server's environment (Render), never in code, and is rate-limited (§7.5). The question editor uses it too, and its forms only work from the dashboard's own pages (§7.7).
- HTTPS only. MongoDB Atlas with encryption at rest and IP access lists. `helmet`, CORS limited to known origins, secrets in env vars.

---

## 9. Privacy and data

### 9.1 What is kept

| Data | Where | Purpose | Kept until |
|---|---|---|---|
| Player name and avatar | The phone only | Shown in the game | The app is uninstalled |
| Progress, settings | The phone only | Play | The app is uninstalled |
| Random install ID, lesson results, level, quests, badges, app version | Our API (MongoDB Atlas) | The owner's statistics and the group numbers | 12 months after the install last played (6.0b); then only anonymous totals |

We do **not** collect: names, avatars, emails, accounts, birth dates, photos, voice, location, advertising IDs, device details, contacts, or any free text written by children (typing activities only send whether each answer was right).

### 9.2 Rules

- No third-party SDKs that send data from the app. The app talks only to our own API. Crash reporting is decided in Phase 5.3.
- Logs contain routes (with install IDs masked), status codes and durations, and a lesson ID with its stars: never request bodies, names or install IDs.
- Players see **group numbers only** (§7.4), from 10 installs, never anything about one player, and no rankings.
- The install ID is used only to count each phone once and to keep its results together (internal operations). It is never linked to a person. The privacy note in Phase 5.2 explains this.

---

## 10. Non-functional requirements

| Area | Requirement |
|---|---|
| Platforms | iOS and Android phones, at the current Expo SDK's minimum OS versions. Tablets supported in portrait and landscape layouts from Phase 4.5. |
| Orientation | Portrait on phones |
| Performance | Cold start to G1 < 3 s on a mid-range Android phone; lesson start < 500 ms; animations at 60 fps; API p95 < 300 ms |
| App size | Download < 100 MB |
| Offline | The whole game works offline. Results wait in the queue until they can be sent |
| Reliability | Progress is saved on the phone at the end of every lesson; an upload that fails never loses progress |
| Accessibility | GDD §12: read-aloud, ≥ 48 dp targets (64 dp preferred for children), no color-only cues, screen-reader labels on all controls, system text size respected within limits |
| Localization | English only, but all UI text kept in one strings file so languages can be added later |
| Security | §8; OWASP API Top 10 basics: validation, rate limits, `helmet`, CORS, secrets in env vars |
| Testing | API: Jest + Supertest with in-memory MongoDB for every endpoint. App: node tests for reward, star, unlock, quest, achievement, upload and name logic. Shared rules and content have their own tests. Manual phone test per phase. |
| Code quality | ESLint + Prettier in both `app/` and `api/` |

### Environments

| Env | API | Database | App build | Used for |
|---|---|---|---|---|
| Local | `npm run dev` on the PC | Atlas (or in-memory for tests) | Expo Go / dev build | Daily development |
| Staging | Render (decision Q2) | Atlas | EAS `preview` profile (APK) | Phone testing and the beta |
| Production | Decided in Phase 5.3 | Atlas, backups on | EAS `production` profile | APK release (Phase 5.3), store release (Phase 5.4) |

For now the staging server is the only server (decision Q7).

---

## 11. Decisions log

| # | Question | Decision | Date |
|---|---|---|---|
| Q1 | Email verification and password reset | ~~Added in Phase 5.2~~ No longer needed: there are no accounts (Q7) | 2026-12-17 |
| Q2 | API hosting | Render (free tier for staging; paid plan and a separate production server decided in 5.3) | 2026-12-17 |
| Q3 | Data retention | ~~Keep progress while the account exists~~ Replaced by Q7: install data is deleted after 12 months without play | 2026-12-17 |
| Q4 | Parental consent | ~~Adult confirmation and policy acceptance~~ No longer needed: no accounts and no personal data leave the phone (Q7); Phase 5.2 writes the privacy note | 2026-12-17 |
| Q5 | Max children per parent | ~~5~~ No longer applies: one player per phone (Q7) | 2026-12-17 |
| Q6 | Tablets | Phones only, portrait, for the MVP; tablet layouts optimized from Phase 4.5 | 2026-12-17 |
| Q7 | Accounts and data | No parents, accounts or profiles. Progress lives on the phone in SQLite. Anonymous play results (random install ID, never the name or avatar) go to our API and MongoDB Atlas, because a phone can't reach Atlas safely without our API (the Atlas Data API was retired in 2025). Players see group numbers only. Data is deleted after 12 months without play. Old account data is deleted after 6.0a is live, with the owner's confirmation | 2026-12-19 |
| Q8 | Questions without a new app build | The lessons move to MongoDB Atlas as a history of releases, served by `GET /content`; phones download changed lessons, keep them for offline play and fall back to those built in. The app never connects to Atlas. Published by script until the editor in Phase 6.7b | 2026-12-21 |
| Q9 | Changing questions without the repo | A question editor in the owner's dashboard (drafts, the full content checks, preview, publish, history, roll back), plain HTML forms behind the dashboard password. Edit keeps a question's ID; Replace gives a new one. Hearthvale's avoided words are checked for that world only | 2026-12-21 |
| Q10 | All content in Atlas | Lessons, worlds, quests, badges, skills and avatars live only in Atlas, in one release history; the JSON leaves git (the schemas, checker, manifest, word rules and a test sample stay). Builds download the content from the API and a fresh install plays offline. Quests and badges keep their IDs; new worlds, guides and avatars still need an app build. Older apps get lessons only | 2026-12-21 |
| Q11 | Editing worlds, quests and badges | Pages in the owner's content editor for each world, each world's quests, the badges and the skill names: text and numbers only, with the same drafts, checks, publish and roll back as questions. No avatar page and no map spots | 2026-12-21 |

## 12. Traceability

| GDD section | Covered by |
|---|---|
| §4 Who plays | G1 as the first screen, G11, `bq.player` |
| §5 Core loop | Screens G1–G6 |
| §6 Lessons, mistakes, stars | G3–G5, shared star rules, server rule 4 in §7.3 |
| §4 Paths | G1, G2 tabs, `bq.settings`, `shared/paths.js` |
| §7 Progression, levels | `bq.progress`, unlock rule in §5 |
| §8 Rewards | Shared reward functions |
| §9 Character | Avatar in G11, HUD and map |
| §10 Quests | G7, `bq.progress` |
| §11 Achievements | G10, `bq.progress` |
| §5 Break nudge | Overlay, device session timer |
| §13 Child safety and privacy | §8, §9; `installs` and `lessonresults` hold nothing personal |
