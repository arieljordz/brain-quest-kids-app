# BrainQuest Kids: Software Requirements Specification

**Version:** 1.0 · **Status:** ✅ Approved (2026-12-17) · **Scope:** MVP (Stages 1–5 of the [roadmap](ROADMAP.md))
**Based on:** [GDD v1.0](GDD.md)

Decisions made during review are recorded in [section 11](#11-decisions-log). Update this document and the log whenever a requirement changes.

---

## 1. System overview

```mermaid
flowchart LR
    subgraph Phone["Mobile app (Expo)"]
        UI[Screens] --> Stores[Zustand stores]
        Stores --> Local[(Device storage<br/>AsyncStorage → SQLite)]
        Stores --> Client[API client<br/>TanStack Query]
        Content1[Bundled content packs]
        Secure[(SecureStore<br/>tokens)]
    end
    subgraph Server["API (Express)"]
        Routes --> Services
        Services --> DB[(MongoDB Atlas)]
        Content2[Same content packs<br/>loaded at startup]
        Services --> Content2
    end
    Client -- HTTPS / JSON --> Routes
```

| Part | Responsibility |
|---|---|
| **Mobile app** | All UI and gameplay. Plays content from packs bundled in the app. Keeps a local copy of each child's progress so play is instant (and fully offline from Phase 5.1). |
| **API** | Accounts, child profiles, and the **authoritative** record of progress, rewards, quests, achievements and inventory. Re-checks every lesson result against the content packs. |
| **Content packs** (`content/`) | Worlds, lessons, activities, quests, achievements and shop items as JSON. The same files are bundled into the app and loaded by the API. |

### Source of truth

| Data | Source of truth | Why |
|---|---|---|
| Learning content | `content/` in the repo | Versioned with the code; no CMS until Phase 6.4 |
| Lesson results, XP, coins, stars, levels | **Server** | Prevents lost or duplicated rewards; works across devices |
| Quests, achievements, inventory | **Server** | Same reason |
| Sound settings, active child on this device | **Device** | Per-device preferences |
| Tokens | **Device** (SecureStore) | Never stored elsewhere on the device |

The app shows rewards immediately using the same game-rule functions as the server. These live in **`shared/`**, a small plain-JavaScript package with no dependencies (stars, rewards, level curve, unlocks, quest and achievement checks), imported by both `app/` and `api/`. When the server's response arrives, the app replaces its local values with the server's.

---

## 2. Users and roles

| Role | How they get in | Can do |
|---|---|---|
| **Parent** | Email + password | Everything in the parent area: manage children, view reports, account settings, delete or export data |
| **Child** | Picks their profile on a device where a parent is logged in | Play, shop, view quests and trophies. Never sees account, settings or external links without passing the parental gate |

Children have **no login** of their own. All API calls are made with the parent's token, plus the child ID in the URL. The server checks that the child belongs to that parent.

---

## 3. Screens

### 3.1 Screen list

| ID | Screen | Area | Description | Built in |
|---|---|---|---|---|
| A1 | Welcome | Auth | App name, art, "Create account" and "Log in" | 1.1 / 1.3 |
| A2 | Sign up | Auth | Parent name, email, password, adult confirmation, consent checkbox, links to privacy policy and terms | 1.3 |
| A3 | Log in | Auth | Email, password | 1.3 |
| C1 | Who's playing? | Profiles | Big avatar cards for each child, "Add child" (gated), "Parents" button (gated) | 1.4 |
| C2 | Add / edit child | Profiles (gated) | Display name, avatar (8 options), grade | 1.4 |
| G1 | World select | Child | Numeria and Letterwood cards with progress (stars / lessons); HUD at top | 3.1 |
| G2 | World map | Child | Scrollable map of crystal nodes; avatar on current node; quest giver; HUD | 3.1 |
| G3 | Lesson intro | Child | Guide character, lesson goal (read aloud), "Start" | 2.3 |
| G4 | Activity player | Child | One activity at a time, progress bar, 🔊 read-aloud, hint from Pip, exit button | 2.1–2.3 |
| G5 | Lesson results | Child | Stars, correct count, guide message | 2.3 |
| G6 | Rewards | Child | XP bar fill, coins count-up, level-up celebration | 2.4 |
| G7 | Quest log | Child | Active and completed quests with progress bars | 3.2 |
| G8 | Shop | Child | Items by slot, price, level lock, preview on character, buy | 4.2 |
| G9 | Wardrobe | Child | Owned items, equip / unequip | 4.2 |
| G10 | Trophy room | Child | Unlocked badges and locked silhouettes with hints | 4.3 |
| G11 | Child settings | Child | Music and sound effect toggles, "Switch player" | 4.5 |
| P1 | Parent home | Parent (gated) | List of children with summary, "Add child", account link | 4.4 |
| P2 | Child report | Parent | Level, lessons, time this week, accuracy, per-world and per-skill breakdown, recent activity | 4.4 |
| P3 | Account settings | Parent | Change name and password, log out, export data, delete account, privacy policy and terms | 4.4 / 5.2 |
| D1 | Activity playground | Dev builds only | Play any activity or lesson by ID | 2.1 |

**Overlays (modals):** parental gate · exit-lesson confirmation · quest complete · achievement unlocked · level-up · break nudge (after ~20 min of play) · offline/error toast (parent area only).

### 3.2 Navigation map

```mermaid
flowchart TD
    A1[A1 Welcome] --> A2[A2 Sign up]
    A1 --> A3[A3 Log in]
    A2 --> C1
    A3 --> C1[C1 Who's playing?]
    C1 -- gate --> C2[C2 Add/edit child]
    C1 -- gate --> P1[P1 Parent home]
    C1 -- pick child --> G1[G1 World select]
    G1 --> G2[G2 World map]
    G2 --> G3[G3 Lesson intro] --> G4[G4 Activity player] --> G5[G5 Results] --> G6[G6 Rewards] --> G2
    G2 --> G7[G7 Quest log]
    G1 & G2 --> G8[G8 Shop] <--> G9[G9 Wardrobe]
    G1 & G2 --> G10[G10 Trophy room]
    G1 --> G11[G11 Child settings] --> C1
    P1 --> P2[P2 Child report]
    P1 --> P3[P3 Account settings]
    P1 --> C2
```

### 3.3 Expo Router layout

Routes live in `app/src/app/` (Expo Router's `src/` layout); other app code sits next to it in `app/src/`. The parent area is a plain `parent/` folder, not a `(parent)` group, because a group's `index.js` would clash with the root `/` route.

```
app/src/app/
  _layout.js              root: providers, auth redirect
  index.js                redirects to /welcome (or /profiles when logged in)
  (auth)/welcome.js  sign-up.js  log-in.js
  profiles/index.js       C1
  profiles/[id].js        C2 (id = "new" for add)
  (child)/_layout.js      requires active child; shows HUD
  (child)/worlds.js       G1
  (child)/map/[worldId].js                  G2
  (child)/lesson/[lessonId]/index.js        G3
  (child)/lesson/[lessonId]/play.js         G4
  (child)/lesson/[lessonId]/results.js      G5 + G6
  (child)/quests.js  shop.js  wardrobe.js  trophies.js  settings.js
  parent/_layout.js       requires recent gate pass
  parent/index.js  child/[id].js  account.js        P1, P2, P3 (/parent, /parent/child/:id, /parent/account)
  dev/playground.js       D1 (only in development builds)
```

---

## 4. Content identifiers

Content lives in the app bundle, so the database stores **string IDs** that point into the packs. IDs never change once released.

| Thing | ID format | Example |
|---|---|---|
| World | `<world>` | `numeria` |
| Lesson | `<world>.l<nn>` | `numeria.l04` |
| Activity | `<lesson>.a<nn>` | `numeria.l04.a07` |
| Quest | `<world>.q<n>` | `letterwood.q2` |
| Achievement | `ach.<slug>` | `ach.first-light` |
| Shop item | `item.<slot>.<slug>` | `item.hat.wizard` |
| Avatar | `avatar.<slug>` | `avatar.kid-1`, `avatar.fox` |
| Skill tag | `<subject>.<skill>` | `math.addition-10` |

The exact JSON format is defined in Phase 0.3 (`content/schema/`).

---

## 5. Data model (MongoDB)

All collections have `_id` (ObjectId), `createdAt` and `updatedAt` (Date) unless noted. Child IDs are ObjectIds.

### 5.1 `parents`

| Field | Type | Notes |
|---|---|---|
| email | String | Required, unique, lowercased, trimmed |
| passwordHash | String | bcrypt, cost 12 |
| name | String | 1–50 chars |
| isAdultConfirmed | Boolean | Must be true to register |
| consent | Object | `{ version: String, acceptedAt: Date }`: privacy policy / terms version accepted |
| emailVerifiedAt | Date \| null | Added in Phase 5.2 (decision Q1) |
| deletedAt | Date \| null | Set when deletion is requested; purge job removes the data (section 9) |

**Indexes:** `email` unique.

### 5.2 `refreshTokens`

| Field | Type | Notes |
|---|---|---|
| parentId | ObjectId | → parents |
| tokenHash | String | SHA-256 of the token; the raw token is never stored |
| expiresAt | Date | 30 days from issue |
| revokedAt | Date \| null | Set on logout, rotation or password change |
| replacedBy | ObjectId \| null | For rotation reuse detection |

**Indexes:** `tokenHash` unique; `expiresAt` TTL; `parentId`.

### 5.3 `childProfiles`

| Field | Type | Notes |
|---|---|---|
| parentId | ObjectId | → parents |
| displayName | String | 1–20 chars, first name or nickname: letters (any language), spaces, hyphens, apostrophes and dots; no digits or @ so emails and phone numbers can't be entered |
| avatarId | String | e.g. `avatar.fox` |
| grade | Number | 1–6 (MVP content covers 1–2) |

**Indexes:** `parentId`. Max **5** children per parent (checked in the service). Deleting a child removes the profile and all their data at once (no soft delete).

### 5.4 `playerStats` (one per child)

| Field | Type | Notes |
|---|---|---|
| childId | ObjectId | Unique |
| xp | Number | Total XP, never decreases |
| level | Number | Derived from xp with the GDD curve; stored for fast reads |
| coins | Number | Current balance, ≥ 0 |
| totalStars | Number | Sum of best stars over all lessons |
| daysPlayed | [String] | Distinct local dates `YYYY-MM-DD` (for "played on N days"); capped at 366 entries |
| retrySuccesses | Number | Answers right on the 3rd try, for *Never Give Up* (4.3). Missing for a child from before 4.3: then counted once from their attempts |
| lastPlayedAt | Date | |

**Indexes:** `childId` unique.

### 5.5 `attempts` (one per finished lesson run)

| Field | Type | Notes |
|---|---|---|
| childId | ObjectId | |
| clientResultId | String | UUID made by the app; **idempotency key** |
| lessonId | String | e.g. `numeria.l04` |
| contentVersion | String | Pack version the lesson came from |
| startedAt / finishedAt | Date | From the device |
| durationMs | Number | Active time, capped per activity at 5 min |
| activities | [Object] | `{ activityId, correct: Boolean, tries: 1–3, hintUsed: Boolean, revealed: Boolean, timeMs }` |
| firstTryCorrect | Number | Computed by the server |
| stars | Number | 1–3, computed by the server |
| rewards | Object | `{ xp, coins }` granted by the server for this run |

**Indexes:** `{ childId, clientResultId }` unique; `{ childId, finishedAt: -1 }`.

### 5.6 `learningProgress` (one per child per lesson)

| Field | Type | Notes |
|---|---|---|
| childId | ObjectId | |
| lessonId | String | |
| worldId | String | For per-world queries |
| bestStars | Number | 0–3 |
| completions | Number | Times finished |
| bestFirstTryAccuracy | Number | 0–1 |
| firstCompletedAt / lastPlayedAt | Date | |

**Indexes:** `{ childId, lessonId }` unique; `{ childId, worldId }`.

Unlocks are **not stored**: node N is unlocked if node N−1 has `bestStars ≥ 1` (GDD §7).

### 5.7 `questProgress`

| Field | Type | Notes |
|---|---|---|
| childId | ObjectId | |
| questId | String | |
| progress | Number | Current count toward the goal |
| target | Number | Copied from content when created |
| completedAt | Date \| null | Reward is granted exactly once, when this is first set |

**Indexes:** `{ childId, questId }` unique.

### 5.8 `achievements` (one per child per unlocked badge)

| Field | Type | Notes |
|---|---|---|
| childId | ObjectId | |
| achievementId | String | |
| unlockedAt | Date | |

**Indexes:** `{ childId, achievementId }` unique. Only unlocked badges are stored.

### 5.9 `inventory` (one per child)

| Field | Type | Notes |
|---|---|---|
| childId | ObjectId | Unique |
| owned | [Object] | `{ itemId, acquiredAt, source: "shop" \| "quest" }` |
| equipped | Object | `{ hat, outfit, accessory, pet }`, each an itemId or null |

**Indexes:** `childId` unique.

### 5.10 Post-MVP collections (not specified yet)

`contentPacks` and the admin users that edit them (Phase 6.4), `syncEvents` (Phase 6.9). The overview's `subjects`, `worlds`, `lessons`, `activities` and `quests` collections are replaced in the MVP by the content packs, and move into `contentPacks` in Phase 6.4.

---

## 6. Device storage

| Data | Where | Phase |
|---|---|---|
| Access and refresh tokens | SecureStore | 1.3 |
| Last active child ID on this device (preselected on "Who's playing?") | AsyncStorage | 1.4 |
| Cached progress per child (stats, learningProgress, quests, achievements, inventory) | AsyncStorage → SQLite in 5.1 | 2.4 / 3.4 |
| Pending lesson results queue | AsyncStorage → SQLite in 5.1 | 3.4 |
| Music / sound settings (`bq.settings`) | AsyncStorage | 4.5 |
| Session timer for the break nudge | Memory only | 4.5 |
| Content packs | App bundle (read-only) | 2.1 |

On logout, everything except sound settings is wiped from the device. *(Not yet done for cached progress and the results queue; see the 3.4 notes.)*

**Sync (3.4).** The app works out rewards itself with the shared rules so the rewards screen is instant, then queues the result and sends it. Unsent results are retried every 15 s (backing off to 10 minutes), when the app returns to the front, and after the next lesson; a result the server refuses (4xx other than 401/408/429) is dropped. When a child is picked on "Who's playing?", queued results are sent first and then `GET /progress` replaces the device's copy; if results are still waiting, the device keeps its own copy until they are sent. Only the device tracks which level-ups were celebrated and which quests the guide has offered.

---

## 7. REST API

**Base URL:** `/api/v1` · **Format:** JSON · **Auth:** `Authorization: Bearer <accessToken>` unless marked public.

### 7.1 Conventions

- **Errors** always use this shape, with a stable `code` the app can switch on:
  ```json
  { "error": { "code": "VALIDATION_FAILED", "message": "Human-readable text", "details": [{ "field": "email", "issue": "invalid" }] } }
  ```
  Common codes: `VALIDATION_FAILED` (400), `UNAUTHENTICATED` (401), `TOKEN_EXPIRED` (401), `FORBIDDEN` (403), `NOT_FOUND` (404), `CONFLICT` (409), `INSUFFICIENT_COINS` (409), `LIMIT_REACHED` (409), `PAYLOAD_TOO_LARGE` (413, body over 100 kB), `RATE_LIMITED` (429), `INTERNAL` (500).
- Every response carries an `X-Request-Id` header, which is also in the server log line for that request.
- A child that doesn't belong to the caller returns **404**, not 403, so IDs can't be probed.
- Dates are ISO 8601 strings in UTC.
- Request bodies are validated (zod); unknown fields are rejected.

### 7.2 Endpoints

| Method | Path | Auth | Purpose | Used by | Phase |
|---|---|---|---|---|---|
| GET | `/health` (outside `/api/v1`) | public | Status and DB connection | ops | 1.2 |
| POST | `/auth/register` | public | Create parent; returns tokens and parent | A2 | 1.3 |
| POST | `/auth/login` | public | Returns tokens and parent | A3 | 1.3 |
| POST | `/auth/refresh` | public (refresh token in body) | Rotate tokens | API client | 1.3 |
| POST | `/auth/logout` | ✓ | Revoke the refresh token | P3, G11 | 1.3 |
| GET | `/me` | ✓ | Current parent | Root layout | 1.3 |
| PATCH | `/me` | ✓ | Change name (`{ name }`; the email can't be changed) | P3 | 4.4 |
| POST | `/me/password` | ✓ | Change password (`{ currentPassword, newPassword }`); revokes every session and returns new tokens for this device | P3 | 4.4 |
| GET | `/me/export` | ✓ | All data for the parent and their children as JSON | P3 | 5.2 |
| DELETE | `/me` | ✓ | Delete account and all children (needs password) | P3 | 5.2 |
| GET | `/children` | ✓ | List children with stats summary | C1, P1 | 1.4 |
| POST | `/children` | ✓ | Create child (+ empty playerStats, inventory) | C2 | 1.4 |
| PATCH | `/children/:id` | ✓ | Edit name, avatar, grade | C2 | 1.4 |
| DELETE | `/children/:id` | ✓ | Delete child and all their data | C2, P1 | 1.4 |
| GET | `/children/:id/progress` | ✓ | Everything needed to restore a child (below) | C1 (on pick), G1 | 3.4 |
| POST | `/children/:id/lesson-results` | ✓ | Submit a finished lesson (below) | G5 | 3.4 |
| POST | `/children/:id/purchases` | ✓ | Buy an item `{ itemId }` | G8 | 4.2 |
| PUT | `/children/:id/equipped` | ✓ | Set equipped items `{ hat, outfit, accessory, pet }` | G9 | 4.2 |
| GET | `/children/:id/report` | ✓ | Parent report (below) | P2 | 4.4 |

### 7.3 Key payloads

**`POST /auth/register`**
```json
// request
{ "name": "Sam", "email": "sam@example.com", "password": "********",
  "isAdultConfirmed": true, "consentVersion": "2026-12" }
// 201 response
{ "parent": { "id": "…", "name": "Sam", "email": "sam@example.com" },
  "accessToken": "…", "refreshToken": "…" }
```

Errors: `409 CONFLICT` (details field `email`) if the email is already registered; `400 VALIDATION_FAILED` if `isAdultConfirmed` isn't `true` or `consentVersion` isn't the current version (`2026-12`). `POST /auth/login` and `POST /auth/refresh` return the same shape with `200`. `POST /auth/logout` takes `{ "refreshToken": "…" }` and returns `204`.

**`GET /children/:id/progress`**
```json
{ "stats": { "xp": 450, "level": 4, "coins": 120, "totalStars": 11, "daysPlayed": 3, "lastDayPlayed": "2027-01-05", "retrySuccesses": 1 },
  "lessons": [{ "lessonId": "numeria.l01", "bestStars": 3, "completions": 2 }],
  "quests": [{ "questId": "numeria.q1", "progress": 2, "target": 3, "completedAt": null }],
  "achievements": [{ "achievementId": "ach.first-light", "unlockedAt": "…" }],
  "inventory": { "owned": ["item.hat.cap-red"], "equipped": { "hat": "item.hat.cap-red", "outfit": null, "accessory": null, "pet": null } } }
```

**`POST /children/:id/lesson-results`**
```json
// request
{ "clientResultId": "9b1c…", "lessonId": "numeria.l04", "contentVersion": "1.0.0",
  "startedAt": "…", "finishedAt": "…", "localDate": "2027-01-15",
  "activities": [{ "activityId": "numeria.l04.a01", "correct": true, "tries": 1, "hintUsed": false, "revealed": false, "timeMs": 8200 }] }
// 200 response
{ "result": { "stars": 3, "firstTryCorrect": 10, "rewards": { "xp": 120, "coins": 35 } },
  "levelUp": { "from": 3, "to": 4 },
  "questsCompleted": [{ "questId": "numeria.q1", "rewards": { "xp": 50, "coins": 30 } }],  // plus "itemId" when the quest gives an item
  "achievementsUnlocked": ["ach.shining-star"],
  "progress": { /* same shape as GET /progress */ } }
```
Server rules:
1. If `clientResultId` already exists for this child, return the stored outcome (`result`, `levelUp`, `questsCompleted`, `achievementsUnlocked`) unchanged, with the child's current `progress`, and change nothing (**idempotent**). Two copies arriving at once are caught by the unique index: one is saved, the other gets its outcome.
2. Reject (`400 VALIDATION_FAILED`) unknown lessons, lessons of worlds not open yet (`WORLDS_NOT_OPEN`; none since Letterwood opened in 4.1), and activity lists that don't match the lesson's activities in order. The server checks against the content it was deployed with; `contentVersion` is stored with the attempt. A correct activity needs `tries` (1–3); an activity the app couldn't show is sent as `{ activityId, skipped: true }` and counts neither way.
3. Compute `firstTryCorrect`, stars and rewards with the shared reward functions (GDD §6–8). Never trust rewards sent by the app.
4. In one transaction: insert the attempt, update `learningProgress`, `playerStats`, quest progress, achievements, and grant quest/achievement rewards. Badges are checked against everything the child has done so far (`shared/achievements.js`), so one earned before badges existed unlocks on the next lesson; each is stored once (unique `{ childId, achievementId }`) with its reward, and `achievementsUnlocked` lists the new ones in content order.
5. Accept results up to 30 days old (for offline play); reject `finishedAt` in the future.

**`POST /children/:id/purchases`** checks the item exists and is sold in the shop (quest prizes aren't: 400), the child's level meets the item's level requirement (403 `FORBIDDEN`), the child doesn't already own it (409 `CONFLICT`), and coins are enough (409 `INSUFFICIENT_COINS`). It deducts coins and adds the item in one transaction, guarded so two purchases at once can't spend the same coins, then runs the achievement checks (for *First Treasure*, from 4.3), returning **201** with the updated `progress` and any `achievementsUnlocked`. Buying needs a connection; the app sends unsent lesson results first.

**`PUT /children/:id/equipped`** takes all four slots (each an item id or `null`). Every item must be owned and fit its slot (400 with the slot as `field` otherwise). Returns **200** with the updated `progress`. The app saves a new look on the device first and sends it when it can, so the wardrobe works offline.

**`GET /children/:id/report`** (all times in the parent's device time zone, passed as `?tz=`, an IANA name like `Asia/Manila`; UTC if left out, 400 if unknown)
```json
{ "summary": { "level": 4, "lessonsCompleted": 7, "totalStars": 16, "minutesThisWeek": 42, "lessonsThisWeek": 3, "firstTryAccuracy": 0.82, "answered": 70 },
  "week": { "from": "2026-12-12", "to": "2026-12-18", "timeZone": "Asia/Manila" },
  "worlds": [{ "worldId": "numeria", "lessonsCompleted": 5, "lessonsTotal": 10, "stars": 12, "starsTotal": 30, "firstTryAccuracy": 0.9 }],
  "skills": { "strongest": [{ "tag": "math.counting-20", "name": "Counting to 20", "accuracy": 0.96, "answered": 25 }],
              "needsPractice": [{ "tag": "math.subtraction-10", "name": "Taking away within 10", "accuracy": 0.58, "answered": 12 }] },
  "recent": [{ "lessonId": "numeria.l05", "stars": 2, "finishedAt": "…", "minutes": 8, "firstTryAccuracy": 0.7 }] }
```
- **This week** is today and the 6 days before, in that time zone. `minutesThisWeek` adds up the lessons' play time (each activity capped at 5 minutes, §5.5).
- **Accuracy** is right on the first try, out of every answered activity; skipped ones don't count.
- **Skills** come from each activity's `skillTags`, named from `content/global/skills.json`. A skill is judged after 5 answered questions: *strongest* is the top 3 at 80% or more, *needs practice* up to 3 under 70%, lowest first. `recent` is the last 10 lessons, newest first.

---

## 8. Authentication and parental gate

### 8.1 Auth

| Item | Rule |
|---|---|
| Password | 8–128 chars; checked against a short list of very common passwords; bcrypt cost 12 |
| Access token | JWT (HS256), 15 minutes, contains `sub` (parentId) only |
| Refresh token | Random 256-bit string, 30 days, stored hashed, **rotated on every refresh**; reusing one that was already rotated revokes all the parent's sessions. A logged-out or expired token is simply rejected. The app refreshes one request at a time so it never trips this itself |
| Login errors | Same message for unknown email and wrong password; an unknown email still runs a bcrypt comparison so both take the same time |
| Rate limits | Register and login: 10 requests / 15 min per IP + per email; everything else under `/api/v1`: 300 / 15 min per parent (valid token) or per IP (no valid token). Counts are kept in server memory (one instance) |
| Password change | Revokes all other refresh tokens |
| Email verification / password reset | Not in the beta. Both added in Phase 5.2 via a transactional email service (decision Q1) |

### 8.2 Parental gate

- Shown before: add/edit/delete child, the parent area, any external link (privacy policy, terms, store pages).
- Challenge: a multiplication written in words with a numeric answer, e.g. *"Type the answer to seven times eight"*, using a number pad. Numbers are random (6–9 × 6–9) each time.
- Three wrong answers close the gate; a new challenge is needed.
- A passed gate lasts **5 minutes** while the user stays in the parent area; leaving to the child area ends it. It is kept in memory only, so restarting the app also closes it.
- In the app the gate is a modal route, `/gate?next=<path>`; gated screens redirect to it, and it only continues to `/parent…` or `/profiles/<id>`.
- The gate is a UI barrier, not a security control: the API never relies on it.

---

## 9. Privacy and data

### 9.1 What we store

| Data | About | Purpose | Kept until |
|---|---|---|---|
| Parent name, email, password hash, consent record | Parent | Account and login | Account deletion |
| Child display name, avatar, grade | Child (entered by parent) | Show the profile, pick content | Child or account deletion |
| Lesson attempts, progress, stats, quests, achievements, inventory | Child | Gameplay and parent reports | Child or account deletion; no automatic deletion of old attempts in the MVP (decision Q3) |
| Refresh tokens (hashed) | Parent | Sessions | Expiry (30 days) |

We do **not** collect: child birth dates, photos, voice, location, device advertising IDs, contacts, or any free text written by children (typing activities only accept answers to the activity and are not stored as free text beyond the correct/incorrect result).

### 9.2 Rules

- No third-party SDKs that send data from the app, except our own API. Crash reporting is decided in Phase 5.2/5.3.
- Logs contain IDs, routes, status codes and durations only: never request bodies, names, emails or tokens.
- HTTPS only. MongoDB Atlas with encryption at rest and IP access lists.
- **Account deletion:** marks the account deleted immediately (login stops working), deletes all parent and child documents within 24 hours, and the deletion reaches database backups within **30 days** (decision Q3).
- **Data export:** `GET /me/export` returns everything above as one JSON file.
- **Consent:** sign-up requires confirming the user is an adult and accepting the privacy policy and terms; the accepted version and time are stored. This is the method for the beta. In Phase 5.2 it is reviewed against COPPA (ideally with a lawyer), adding email verification as part of consent if needed (decision Q4).

---

## 10. Non-functional requirements

| Area | Requirement |
|---|---|
| Platforms | iOS and Android phones, at the current Expo SDK's minimum OS versions. Tablets supported in portrait and landscape layouts from Phase 4.5. |
| Orientation | Portrait on phones for the MVP |
| Performance | Cold start to C1 < 3 s on a mid-range Android phone; lesson start < 500 ms; animations at 60 fps; API p95 < 300 ms for all endpoints |
| App size | Download < 100 MB for the MVP |
| Reliability | No lesson result is ever lost: results stay queued on the device until the server confirms them |
| Offline | Phase 3.4: results queued while offline. Phase 5.1: the whole child area works offline after the first login |
| Accessibility | GDD §12: read-aloud, ≥ 48 dp targets (64 dp preferred for children), no color-only cues, screen-reader labels on all controls, system text size respected within limits |
| Localization | English only, but all UI text kept in one strings file so languages can be added later |
| Security | OWASP API Top 10 basics: validation, auth on every non-public route, ownership checks, rate limits, `helmet`, CORS limited to known origins, secrets in env vars |
| Testing | API: Jest + Supertest with in-memory MongoDB for every endpoint. App: Jest unit tests for reward, star, unlock, quest and achievement logic. Manual phone test per phase. |
| Code quality | ESLint + Prettier in both `app/` and `api/` |

### Environments

| Env | API | Database | App build | Used for |
|---|---|---|---|---|
| Local | `npm run dev` on the PC | Atlas dev DB (or in-memory for tests) | Expo Go / dev build | Daily development |
| Staging | Render (decision Q2) | Atlas staging DB | EAS `preview` profile | Phone testing from Phase 3.4, beta |
| Production | Render (paid plan) | Atlas production DB, backups on | EAS `production` profile | APK release (Phase 5.3), store release (Phase 5.4) |

---

## 11. Decisions log

| # | Question | Decision | Date |
|---|---|---|---|
| Q1 | Email verification and password reset | Not in the beta; both added in Phase 5.2, before store launch, via a transactional email service (e.g. Postmark or Amazon SES) | 2026-12-17 |
| Q2 | API hosting | Render (free tier for staging, paid plan for production) | 2026-12-17 |
| Q3 | Data retention | Keep progress while the account exists; purge deleted accounts within 24 hours and from backups within 30 days; no automatic deletion of old attempts in the MVP | 2026-12-17 |
| Q4 | Parental consent | Adult confirmation + policy acceptance for the beta; COPPA review in Phase 5.2, adding email verification to consent if needed | 2026-12-17 |
| Q5 | Max children per parent | 5 | 2026-12-17 |
| Q6 | Tablets | Phones only, portrait, for the MVP; tablet layouts optimized from Phase 4.5 | 2026-12-17 |

## 12. Traceability

| GDD section | Covered by |
|---|---|
| §5 Core loop | Screens G1–G6, `POST /lesson-results` |
| §6 Lessons, mistakes, stars | G3–G5, `attempts`, server rules in §7.3 |
| §7 Progression, levels | `playerStats`, `learningProgress`, unlock rule in §5.6 |
| §8 Reward economy | Shared reward functions, server rule 3 in §7.3 |
| §9 Character and shop | G8, G9, `inventory`, purchases and equipped endpoints |
| §10 Quests | G7, `questProgress` |
| §11 Achievements | G10, `achievements` |
| §5 Break nudge | Overlay, device session timer |
| §13 Child safety | §8.2 parental gate, §9 privacy rules |
