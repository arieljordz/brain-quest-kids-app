# BrainQuest Kids: Development Roadmap

Each phase is small (about 2–5 days) and ends with something you can run and test on a phone.
Tick a box when the phase meets all its acceptance criteria.

**Status key:** ⬜ not started · 🟨 in progress · ✅ done · ⏸ postponed · ⏹ closed without shipping

## How to run a phase

1. Open the phase doc and confirm its scope ("Let's start Phase X.Y").
2. Claude builds it.
3. You test it on your phone using the phase's *How to test* steps.
4. Fix what comes up, tick the box here, commit, and move on.

---

## Stage 0: Planning (week 1)

- [x] ✅ [0.1 Game Design Document (GDD)](phases/0.1-gdd.md)
- [x] ✅ [0.2 Software Requirements Specification (SRS)](phases/0.2-srs.md)
- [x] ✅ [0.3 Content schema](phases/0.3-content-schema.md)

## Stage 1: Foundation (weeks 2–3)

- [x] ✅ [1.1 Expo app skeleton](phases/1.1-app-skeleton.md)

## Stage 2: Core game loop (weeks 4–5)

- [x] ✅ [2.1 Activity engine: multiple choice](phases/2.1-activity-multiple-choice.md)
- [x] ✅ [2.2 More activity types](phases/2.2-activity-types.md)
- [x] ✅ [2.3 Lesson flow](phases/2.3-lesson-flow.md)
- [x] ✅ [2.4 Rewards: XP, stars, levels](phases/2.4-rewards.md)

## Stage 3: First world (weeks 6–7)

- [x] ✅ [3.1 World map](phases/3.1-world-map.md)
- [x] ✅ [3.2 Quests](phases/3.2-quests.md)
- [x] ✅ [3.3 Math World content (grades 1–2)](phases/3.3-math-content.md)

> 🎯 **Milestone: playable demo.** Test with a real child before going on.

## Stage 4: MVP completion (weeks 8–10)

- [x] ✅ [4.1 English World (grades 1–2)](phases/4.1-english-world.md)
- [x] ✅ [4.3 Achievements](phases/4.3-achievements.md)
- [x] ✅ [4.5 Sound, animation and polish](phases/4.5-polish.md)

> 🎯 **Milestone: MVP.** Numeria and Letterwood are complete and polished. The closed beta (an Android APK shared with testers; TestFlight for iOS once there's an Apple Developer account) starts in 5.3.

## Stage 5: Launch readiness (weeks 11–12)

Decided 2026-12-19: there are no store accounts yet, so v1.0 goes out first as an Android APK shared
by link. Store submission (5.4) waits until there are Google Play and Apple developer accounts.

**Postponed (2026-12-19):** the app works well on the phone, so Stage 6's new worlds come first.
Stage 5 follows before v1.0 is released to families. Until then the app stays a beta for your own
testers, on the staging server.

- [ ] ⏸ [5.2 Privacy and the play data](phases/5.2-privacy-compliance.md)
- [ ] ⏸ [5.3 Beta feedback fixes and APK release](phases/5.3-beta-fixes.md)

> 📦 **Milestone: v1.0 for Android as an APK**, shared by link. iPhones need the App Store (5.4).

- [ ] ⏸ [5.4 Store submission](phases/5.4-store-submission.md): postponed until the store accounts exist

> 🚀 **Milestone: v1.0 in the App Store and Google Play.**

## Stage 6: After launch (about 1–2 weeks each)

See [phases/6-post-launch.md](phases/6-post-launch.md). **Next up (2026-12-19), ahead of Stage 5:** more new worlds (6.2, 6.4).

- [x] ✅ [6.0a Simplify: no accounts, progress on the phone](phases/6.0a-simplify.md)
- [x] ✅ [6.0b Owner dashboard and group numbers](phases/6.0b-dashboard.md)
- [x] ✅ [6.1 Science World](phases/6.1-science-world.md)
- [x] ✅ [6.2 Geography & History World](phases/6.2-geography-history-world.md)
- [x] ✅ [6.3a Grades 3–4 for Numeria and Letterwood](phases/6.3a-grades-3-4-math-english.md)
- [x] ✅ [6.3b Grades 3–4 for Sproutspire and Atlas Isles](phases/6.3b-grades-3-4-science-geography.md)
- [x] ✅ [6.4 Life Skills World](phases/6.4-life-skills-world.md)
- [x] ✅ [6.4b Grades 3–4 for Hearthvale](phases/6.4b-hearthvale-grades-3-4.md)
- [x] ✅ [6.5a Grades 5–6 for Numeria and Letterwood](phases/6.5a-grades-5-6-math-english.md)
- [x] ✅ [6.5b Grades 5–6 for Sproutspire and Atlas Isles](phases/6.5b-grades-5-6-science-geography.md)
- [x] ✅ [6.5c Grades 5–6 for Hearthvale](phases/6.5c-grades-5-6-life-skills.md)
- [x] ✅ [6.6 On-screen Back button](phases/6.6-back-button.md)
- [x] ✅ [6.7a Questions from Atlas](phases/6.7a-questions-from-atlas.md)
- [x] ✅ [6.7b Question editor](phases/6.7b-question-editor.md)
- [x] ✅ [6.7c All content in Atlas](phases/6.7c-all-content-in-atlas.md)
- [x] ✅ [6.7d Editor pages for worlds, quests and badges](phases/6.7d-editor-pages.md)
- [x] ✅ [6.8 3D HUD](phases/6.8-3d-hud.md)
- [x] ✅ [6.9a World scenery and Numeria](phases/6.9a-numeria-scenery.md)
- [x] ✅ [6.9b Scenery for the other four worlds](phases/6.9b-other-worlds-scenery.md)
- [ ] ⏹ [6.10a 3D map trial](phases/6.10a-3d-map-trial.md): one Numeria map. 3D was dropped on 2026-12-26: today's maps stay

---

## Phases that can run in parallel

| Together | Why it's safe |
|---|---|
| 3.3 with 3.1/3.2 | Content is JSON only |
| 4.1 with 4.3 | Content is JSON only |

## Outside-the-code checklist

Start these early, since they take calendar time:

- [ ] Apple Developer account ($99/year) and Google Play Console account ($25 one-time). Needed only for 5.4: the beta and the first release are an Android APK.
- [ ] Art direction and asset source (asset packs, AI art or a designer)
- [ ] Sound effects and music source (royalty-free)
- [ ] A child or two for playtesting after Stage 3
- [ ] Privacy policy hosting (needed by Phase 5.2)
- [ ] MongoDB Atlas project and API hosting (e.g. Render, Railway or Fly.io)
