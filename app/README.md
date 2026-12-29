# BrainQuest Kids: mobile app

Expo SDK 58 · React Native 0.88 · Expo Router · Zustand · expo-sqlite · Reanimated 4 · plain JavaScript

One player per phone, no accounts: the app opens on **Choose a world**. Everything is saved on the phone (SQLite), so the game works offline. Finished lessons are also sent, anonymously, to our API in the background (SRS §6).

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

In development builds, **Settings** has a **🛠 Dev tools** button with a link to every screen. It doesn't appear in release builds.

The same page is the **activity playground**: it lists every activity in the content packs, or plays one by ID (`/dev/activity/<id>`).

### Content

The app bundles the JSON packs from `../content/` (Metro watches that folder, see `metro.config.js`), listed in `src/content/packs.generated.js`. Since Phase 6.7c those files are a download from the API in `.env` (`EXPO_PUBLIC_API_URL`), which git ignores: `npm start`, `npm run android`, `ios` and `web` download first and keep the last download if the API can't be reached; Expo's build servers download before every build (`eas-build-post-install`) and stop the build if that fails. On a fresh copy of the repo, run `npm run content:fetch` from the root once. Lessons, worlds, quests and badges published later reach phones by themselves (`src/content/updates.js`). After changing `metro.config.js`, restart with `npx expo start -c`.

## Scripts

| Command                | What it does                                                                                                  |
| ---------------------- | ------------------------------------------------------------------------------------------------------------- |
| `npx expo start`       | Start the dev server (QR code for Expo Go)                                                                    |
| `npm run web`          | Run in a browser                                                                                              |
| `npm test`             | Unit tests (Node test runner): activities, progress, quests, badges, upload queue, player name                |
| `npm run lint`         | ESLint (Expo rules + React hooks rules)                                                                       |
| `npm run format`       | Format all code with Prettier                                                                                 |
| `npm run format:check` | Check formatting without changing files                                                                       |
| `npm run sounds`       | Rebuild the sound effects and world music in `assets/sounds/` and `assets/music/` (`scripts/make-sounds.mjs`) |
| `npm run icons`        | Rebuild the app icon, Android icon layers, splash image and favicon in `assets/` (`scripts/make-icons.mjs`)   |

Add packages with `npx expo install <package>`, not `npm install`, so versions match the Expo SDK.

## End-to-end tests

[Playwright](https://playwright.dev) plays the web version of the app in Chromium at phone size (`e2e/`): the worlds and maps, a whole lesson with its rewards, leaving a lesson, every activity type, dragging, and the settings. Once per computer, and again after updating Playwright, install its browser:

```powershell
cd app
npx playwright install chromium
```

Then, from `app/`:

| Command                       | What it does                                         |
| ----------------------------- | ---------------------------------------------------- |
| `npm run test:e2e`            | Run all the tests                                    |
| `npm run test:e2e -- --ui`    | Pick tests and watch them step by step               |
| `npx playwright show-report`  | Open the last report, with traces of the failed ones |

- The tests start the app themselves on port 8099, so `npm run web` can stay open.
- They need the content files: on a fresh copy of the repo, run `npm run content:fetch` from the root first. Answers are read from those files, so changing a question doesn't break a test.
- Every request to a server is blocked, so tests never add results to the real statistics. Import `test` from `e2e/helpers/test.js`, not from `@playwright/test`: that is what blocks them.
- The web version isn't the phone app: SQLite, sound, haptics and native gestures still need testing on a phone.

## Beta builds (EAS)

Beta builds are made in the cloud with EAS, using your Expo account. They send results to the staging API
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
     old app, and their progress stays. This works because EAS signs every build with the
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
wake. Play never waits for it: finished lessons stay queued on the phone and are sent later.

## Configuration

Copy `.env.example` to `.env`. Only `EXPO_PUBLIC_*` variables reach the app, and they end up inside the app bundle, so **never put secrets in them**.

| Variable              | Meaning                                                                                                                                  |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `EXPO_PUBLIC_API_URL` | API base URL for the anonymous upload. On a phone, use your computer's LAN IP (e.g. `http://192.168.1.20:4000/api/v1`), not `localhost`. |

## Folder layout

```
app/
  src/
    app/              Routes: every file is a screen (Expo Router)
      (child)/        G1–G11 the game (shows the HUD)
      dev/            D1 dev tools (development builds only)
    components/       Button, Card, Screen, Text, Hud, ...
    stores/           Zustand stores, saved in SQLite (storage.js)
    sync/             The anonymous upload queue
    stats/            Group numbers from the server, saved on the phone
    api/              API client
    theme/            Colors, spacing, type sizes, touch sizes
    strings.js        All user-facing text
    config.js         Settings from environment variables
```

Screen IDs (G1, G4...) match [docs/SRS.md §3](../docs/SRS.md).

## Conventions

- Use theme tokens (`colors`, `spacing`, `touch`...) instead of hard-coded values.
- Game buttons use `size="child"` (64 dp); small secondary buttons can use `size="compact"` (48 dp).
- Put user-facing text in `src/strings.js`.
- No ads, analytics or tracking SDKs; the app talks only to our own API, and never sends the name or avatar (see [CLAUDE.md](../CLAUDE.md)).
