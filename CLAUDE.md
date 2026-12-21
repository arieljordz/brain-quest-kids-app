# BrainQuest Kids

An educational adventure RPG for children aged 6–12 (grades 1–6) on Android and iOS. Kids learn by completing quests, solving activities and exploring learning worlds.

## How we work

- Development follows **[docs/ROADMAP.md](docs/ROADMAP.md)**, one small phase at a time.
- Each phase has its own spec in `docs/phases/`. Before starting a phase, read its doc and the docs it lists under *Depends on*.
- Work only on what the current phase covers. Anything else goes in the phase doc's *Notes / follow-ups*, not into the code.
- A phase is done only when every acceptance criterion is met and the user has tested it on a phone.
- When a phase is done: tick it in `docs/ROADMAP.md`, set its status in the phase doc, and commit.
- If a decision changes the design, update `docs/GDD.md` or `docs/SRS.md` (created in Phase 0) in the same change.

## Tech stack

| Area | Choice |
|---|---|
| Mobile app | React Native + Expo (JavaScript), Expo Router, Zustand, Reanimated |
| Players | One player per phone, no accounts or log-in. The name and avatar stay on the phone |
| Local storage | expo-sqlite (key-value store under the Zustand stores): the phone keeps all progress and the game works offline |
| Backend | Node.js + Express, REST, MongoDB Atlas via Mongoose. Receives anonymous play results (Phase 6.0a), serves group numbers and the owner's password-protected dashboard (Phase 6.0b), serves the questions (Phase 6.7a) and the owner's question editor (Phase 6.7b) |
| Content | Versioned JSON content packs in `content/`. Since Phase 6.7a the lessons' master copy is in MongoDB Atlas, published as releases from the dashboard's question editor or with `npm run content` in `api/`; phones download changed lessons, and `content/` is the copy built into the app |

## Repository layout

```
app/        Expo mobile app (routes in app/src/app/, see app/README.md)
api/        Express backend (anonymous play results)
shared/     Pure JS game rules (stars, rewards, levels, unlocks, quests, achievements) used by app and api
content/    JSON content packs (worlds, lessons, activities, quests) + schema
docs/       Roadmap, phase specs, GDD, SRS
```

## Rules

- **Child safety first:** no ads, third-party analytics or tracking. The app sends only anonymous play results (a random install ID, lessons, stars, level, quests, badges, app version) to our own API, never the player's name or avatar.
- Plain JavaScript (no TypeScript) unless the user decides otherwise.
- Content is data, not code: lessons and activities live in `content/` and must validate against `content/schema/`. After changing lessons, publish them (`cd api && npm run content -- publish`) so Atlas and `content/` stay the same; after edits in the dashboard's question editor, run `npm run content -- pull` before building the app. See `api/README.md`.
- Keep secrets in `.env` files, which are git-ignored. Commit `.env.example` instead.
- In `app/`, add packages with `npx expo install <package>` so versions match the Expo SDK (SDK 58). Expo changes between SDKs: check the versioned docs at docs.expo.dev rather than relying on memory.
