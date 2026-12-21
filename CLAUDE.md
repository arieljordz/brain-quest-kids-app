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
| Backend | Node.js + Express, REST, MongoDB Atlas via Mongoose. Receives anonymous play results (Phase 6.0a), serves group numbers and the owner's password-protected dashboard (Phase 6.0b), serves the game content (Phases 6.7a–6.7c) and the owner's content editor (Phases 6.7b, 6.7d) |
| Content | Lessons, worlds, quests, badges, skills and avatars live in MongoDB Atlas as a history of releases (Phases 6.7a–6.7c), changed in the dashboard's content editor or with `npm run content` in `api/`; phones download changes. `content/` holds the schemas, the checker, `manifest.json`, `word-rules.json` and a test sample in git; its JSON packs are a download git ignores, built into the app |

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
- Content is data, not code: it lives in MongoDB Atlas and must validate against `content/schema/`. To change it from the repo: `cd api && npm run content -- pull`, edit the files in `content/`, `npm run validate-content`, then `npm run content -- publish`. Never commit the content JSON (git ignores it); tests use `content/sample/`. Builds download the content from the API (`npm run content:fetch`). See `content/README.md` and `api/README.md`.
- Keep secrets in `.env` files, which are git-ignored. Commit `.env.example` instead.
- In `app/`, add packages with `npx expo install <package>` so versions match the Expo SDK (SDK 58). Expo changes between SDKs: check the versioned docs at docs.expo.dev rather than relying on memory.
