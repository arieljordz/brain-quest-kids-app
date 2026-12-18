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
| `npm test` | Unit tests for the activity rules in `src/activities/logic.js` (Node test runner) |
| `npm run lint` | ESLint (Expo rules + React hooks rules) |
| `npm run format` | Format all code with Prettier |
| `npm run format:check` | Check formatting without changing files |
| `npm run sounds` | Rebuild the sound effects and world music in `assets/sounds/` and `assets/music/` (`scripts/make-sounds.mjs`) |
| `npm run icons` | Rebuild the app icon, Android icon layers, splash image and favicon in `assets/` (`scripts/make-icons.mjs`) |

Add packages with `npx expo install <package>`, not `npm install`, so versions match the Expo SDK.

## Beta builds (EAS)

Beta builds are made in the cloud with EAS, using your Expo account. They talk to the staging API
(set in `eas.json`, because your `.env` isn't sent to the build). The store IDs are
`com.brainquestkids.app` (`app.json`); change them **before the first build** if you want
others, because the stores never let you change them afterwards.

1. **Once:** make a free account at expo.dev, then from `app/`:
   ```powershell
   npx eas-cli login
   npx eas-cli init
   ```
   `init` links the project and adds its ID to `app.json`: commit that change.
2. **Android beta: an APK.** This is how the beta goes out for now; no Google Play account is
   needed.
   ```powershell
   npx eas-cli build --profile preview --platform android
   ```
   When the build finishes, EAS shows a link and a QR code to the `.apk`. Send the link to your
   testers (or download the file and share it yourself). On the phone, they open it, allow
   "Install unknown apps" for their browser or file app when Android asks, and install.
   - **Updates:** run the same command again and send the new link. Testers install it over the
     old app, and their login and progress stay. This works because EAS signs every build with the
     same key, which it keeps in your Expo account: don't delete it there, or testers would have
     to uninstall first.
   - Google Play Protect may warn that the app is from an unknown developer; testers can choose
     to install anyway.
3. **iOS, TestFlight** (only when you have the Apple Developer Program, $99/year):
   ```powershell
   npx eas-cli build --profile production --platform ios
   npx eas-cli submit --platform ios
   ```
   EAS asks to sign in to Apple and sets up the certificates. In App Store Connect → TestFlight, add
   testers by email.

Google Play (internal testing, then the store) comes in Phase 5.4, once there's a Google Play
Console account: build with `--profile production` for an `.aab` and upload it there.

The staging API sleeps after 15 minutes unused (Render free tier) and takes about a minute to
wake. The app gives up on a request after 15 seconds, so the first login after a quiet spell may
say it can't reach BrainQuest: wait a moment and try again. Finished lessons are kept and sent later.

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
