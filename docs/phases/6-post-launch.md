# Stage 6: After launch

Each item becomes a full phase doc (copy `_TEMPLATE.md`) when we start it. Order can change based on what players ask for.

**Order change (2026-12-19):** Stage 6 starts before Stage 5. First the game becomes simpler (6.0a, 6.0b), then the new worlds (6.1, 6.2, 6.4). Phases that said "v1.0" now need only 4.5. Release to families (Stage 5) comes later, so new worlds get tested by your own beta testers until then.

| # | Phase | Estimate | Summary | Depends on |
|---|---|---|---|---|
| 6.0a | [Simplify](6.0a-simplify.md) | 1–2 weeks | No accounts or parent area: the app opens on "Choose a world" for one player per phone. Progress in SQLite on the phone. No coins, shop or outfits. Anonymous play results go to our API. | 4.5 |
| 6.0b | [Owner dashboard and group numbers](6.0b-dashboard.md) | 1 week | A password-protected `/dashboard` page on the API with installs, active players, lessons per world and day, finishes and stars per lesson, the hardest activities, quests and badges, and app versions. Group numbers in the game ("1,240 Questers have lit this crystal"), never individuals or rankings. Data from installs unplayed for 12 months is deleted; only totals stay. | 6.0a |
| 6.1 | [Science World](6.1-science-world.md): Sproutspire | 1–2 weeks | Grades 1–2: living things, weather, materials, senses, simple forces. New world art and quests. | 4.5 |
| 6.2 | [Geography & History World](6.2-geography-history-world.md) | 1–2 weeks | Grades 1–2: maps, continents, communities, landmarks, then-and-now. Atlas Isles with Pebble the sea turtle. | 4.5 |
| 6.3a | [Grades 3–4 for Numeria and Letterwood](6.3a-grades-3-4-math-english.md) | 1–2 weeks | A second path of 10 grade 3–4 lessons in each world, shown as map tabs next to grades 1–2, both open from the start. New quests and a Champion badge per world. | 6.2 |
| 6.3b | [Grades 3–4 for Sproutspire and Atlas Isles](6.3b-grades-3-4-science-geography.md) | 1–2 weeks | The same for Science and Geography & History. | 6.3a |
| 6.4 | [Life Skills World](6.4-life-skills-world.md) | 1–2 weeks | Grades 1–2: feelings, friends, healthy habits, safety, needs and wants, routines. Hearthvale with Clover the badger. | 6.2 |
| 6.4b | [Grades 3–4 for Hearthvale](6.4b-hearthvale-grades-3-4.md) | 1 week | A Grades 3–4 path for Hearthvale, like 6.3a and 6.3b. | 6.4 |
| 6.5a | [Grades 5–6 for Numeria and Letterwood](6.5a-grades-5-6-math-english.md) | 1–2 weeks | A third path of 10 grade 5–6 lessons in each world, with the existing activity types (word problems and multi-step questions in the prompt). New quests and a Master badge per world. | 6.4b |
| 6.5b | [Grades 5–6 for Sproutspire and Atlas Isles](6.5b-grades-5-6-science-geography.md) | 1–2 weeks | The same for Science and Geography & History. | 6.5a |
| 6.5c | [Grades 5–6 for Hearthvale](6.5c-grades-5-6-life-skills.md) | 1 week | The same for Life Skills. | 6.5b |
| 6.6 | [On-screen Back button](6.6-back-button.md) | 1 day | A ← button in the top bar of the map, Quests, Trophies and Settings, for tablets and phones without a Back button. | 6.5c |
| 6.7a | [Questions from Atlas](6.7a-questions-from-atlas.md) | 1–2 weeks | The questions move to MongoDB Atlas and reach phones through the API without a new app build; phones keep them for offline play. Scripts publish and roll back. | 6.6 |
| 6.7b | [Question editor](6.7b-question-editor.md) | 1–2 weeks | An editor in the owner's dashboard: forms for every question type, checks, drafts, preview, publish and history with roll back. | 6.7a |
| 6.7c | [All content in Atlas](6.7c-all-content-in-atlas.md) | 1–2 weeks | Worlds, quests, badges, skills and avatars join the lessons in Atlas; the JSON leaves git and every build downloads the content. | 6.7b |
| 6.7d | [Editor pages for worlds, quests and badges](6.7d-editor-pages.md) | 1 week | The dashboard editor gets pages for worlds, quests, badges and skill names. | 6.7c |
| 6.8 | [3D HUD](6.8-3d-hud.md) | 1–2 days | A raised, toy-like violet top bar with a gold level badge, XP bar and star that counts up. | 6.6 |
| 6.9a | [World scenery and Numeria](6.9a-numeria-scenery.md) | 1 week | A scenery system drawn in code, and Numeria as a real place: its card and three maps. | 6.8 |
| 6.9b | [Scenery for the other four worlds](6.9b-other-worlds-scenery.md) | 1–2 weeks | The same for Letterwood, Sproutspire, Atlas Isles and Hearthvale. | 6.9a |
| 6.10a | [3D map trial](6.10a-3d-map-trial.md) | Not set | Closed 2026-12-26, 3D dropped: today's maps stay. One Numeria map in real 3D, in a separate test build, to check speed on two phones and whether a child prefers it. | 6.9b |

Coding World was dropped on 2026-12-19 (Phase 6.2), and the later phases were renumbered.

Removed on 2026-12-19, when the game dropped accounts and the parent area: 6.4 Admin portal, 6.5 Parent dashboard and 6.9 Full offline sync (the phone now keeps all progress, so there is nothing to sync).

## Idea backlog

Add ideas from players and beta testers here:

-
