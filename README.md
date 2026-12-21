# BrainQuest Kids

An educational adventure RPG for children aged 6–12 on Android and iOS. Kids learn by completing quests and relighting the Knowledge Crystals of the Realm of Lumina.

| Folder | What's in it |
|---|---|
| [`app/`](app/README.md) | Expo (React Native) mobile app |
| [`api/`](api/README.md) | Express + MongoDB backend that receives anonymous play results |
| `shared/` | Game rules shared by app and API (stars, rewards, levels, unlocks, quests, badges) |
| [`content/`](content/README.md) | Worlds, lessons, quests and badges as JSON, plus the checker |
| [`docs/`](docs/ROADMAP.md) | Roadmap, phase specs, [GDD](docs/GDD.md) and [SRS](docs/SRS.md) |

## Requirements

- Node.js 20 or newer
- The **Expo Go** app on your phone ([Android](https://play.google.com/store/apps/details?id=host.exp.exponent) / [iOS](https://apps.apple.com/app/expo-go/id982107779))

## Quick start

Run the app (see [app/README.md](app/README.md) for details):

```powershell
cd app; npm install; npx expo start
```

Then scan the QR code with Expo Go (Android) or the Camera app (iOS). Your phone and computer must be on the same Wi-Fi.

The game works without the API: it keeps all progress on the phone. To run the API too (needs a MongoDB Atlas connection string in `api/.env`; see [api/README.md](api/README.md)):

```powershell
cd api; npm install; npm run dev
```

The game content lives in MongoDB Atlas (Phase 6.7c); git keeps only its schemas, checker and a test sample. Download it from the API in `app/.env` and check it:

```powershell
npm install; npm run content:fetch; npm run validate-content
```

`npm start` in `app/` downloads it too, and every Expo build downloads it before building.

## How development works

Work follows [docs/ROADMAP.md](docs/ROADMAP.md), one small phase at a time. Each phase has a spec in [docs/phases/](docs/phases/) with its scope, tasks, acceptance criteria and phone test steps.
