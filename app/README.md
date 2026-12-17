# BrainQuest Kids: mobile app

Expo SDK 58 · React Native 0.88 · Expo Router · Zustand · TanStack Query · Reanimated 4 · plain JavaScript

## Run it on your phone

1. Install **Expo Go** on your phone.
2. On your computer:
   ```powershell
   cd app
   npm install
   npx expo start
   ```
3. Scan the QR code: with **Expo Go** on Android, or the **Camera** app on iOS.

Phone and computer must be on the same Wi-Fi. If the phone can't connect (e.g. on a guest or office network), start with a tunnel instead: `npx expo start --tunnel`.

You can also run it in a browser for quick checks: `npm run web`. The phone is what counts for testing.

### Testing every screen

In development builds, the Welcome screen has a **🛠 Dev tools: all screens** button with a link to every screen. It doesn't appear in release builds.

The same page is the **activity playground**: it lists every activity in the content packs, or plays one by ID (`/dev/activity/<id>`).

### Content

The app bundles the JSON packs from `../content/` (Metro watches that folder, see `metro.config.js`). `src/content/packs.generated.js` lists the files; regenerate it from the repository root with `npm run content:index`. After changing `metro.config.js`, restart with `npx expo start -c`.

## Scripts

| Command | What it does |
|---|---|
| `npx expo start` | Start the dev server (QR code for Expo Go) |
| `npm run web` | Run in a browser |
| `npm test` | Unit tests for the pure game rules in `src/activities/logic.js` (Node test runner) |
| `npm run lint` | ESLint (Expo rules + React hooks rules) |
| `npm run format` | Format all code with Prettier |
| `npm run format:check` | Check formatting without changing files |

Add packages with `npx expo install <package>`, not `npm install`, so versions match the Expo SDK.

## Configuration

Copy `.env.example` to `.env`. Only `EXPO_PUBLIC_*` variables reach the app, and they end up inside the app bundle, so **never put secrets in them**.

| Variable | Meaning |
|---|---|
| `EXPO_PUBLIC_API_URL` | API base URL. On a phone, use your computer's LAN IP (e.g. `http://192.168.1.20:4000/api/v1`), not `localhost`. |

## Folder layout

```
app/
  src/
    app/              Routes: every file is a screen (Expo Router)
      (auth)/         A1–A3 welcome, sign up, log in
      profiles/       C1 who's playing, C2 add/edit child
      (child)/        G1–G11 the game (shows the HUD)
      parent/         P1–P3 parent area
      dev/            D1 dev tools (development builds only)
    components/       Button, Card, Screen, Text, Hud, Placeholder
    stores/           Zustand stores (on-device state)
    api/              API client and TanStack Query client
    theme/            Colors, spacing, type sizes, touch sizes
    strings.js        All user-facing text
    config.js         Settings from environment variables
```

Screen IDs (A1, G4...) match [docs/SRS.md §3](../docs/SRS.md). Screens that aren't built yet show a dashed **Placeholder** box naming the phase that builds them.

## Conventions

- Use theme tokens (`colors`, `spacing`, `touch`...) instead of hard-coded values.
- Child-area buttons use `size="child"` (64 dp); parent screens can use `size="compact"` (48 dp).
- Put user-facing text in `src/strings.js`.
- No ads, analytics or tracking SDKs (see [CLAUDE.md](../CLAUDE.md)).
