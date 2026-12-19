# Stage 6: After launch

Each item becomes a full phase doc (copy `_TEMPLATE.md`) when we start it. Order can change based on what players ask for.

**Order change (2026-12-19):** Stage 6 starts before Stage 5. First the game becomes simpler (6.0a, 6.0b), then the new worlds (6.1, 6.2, 6.7). Phases that said "v1.0" now need only 4.5. Release to families (Stage 5) comes later, so new worlds get tested by your own beta testers until then.

| # | Phase | Estimate | Summary | Depends on |
|---|---|---|---|---|
| 6.0a | [Simplify](6.0a-simplify.md) | 1–2 weeks | No accounts or parent area: the app opens on "Choose a world" for one player per phone. Progress in SQLite on the phone. No coins, shop or outfits. Anonymous play results go to our API. | 4.5 |
| 6.0b | [Owner dashboard and group numbers](6.0b-dashboard.md) | 1 week | A password-protected `/dashboard` page on the API with installs, active players, lessons per world and day, finishes and stars per lesson, the hardest activities, quests and badges, and app versions. Group numbers in the game ("1,240 Questers have lit this crystal"), never individuals or rankings. Data from installs unplayed for 12 months is deleted; only totals stay. | 6.0a |
| 6.1 | [Science World](6.1-science-world.md): Sproutspire | 1–2 weeks | Grades 1–2: living things, weather, materials, senses, simple forces. New world art and quests. | 4.5 |
| 6.2 | [Geography & History World](6.2-geography-history-world.md) | 1–2 weeks | Grades 1–2: maps, continents, communities, landmarks, then-and-now. Atlas Isles with Pebble the sea turtle. | 4.5 |
| 6.3a | [Grades 3–4 for Numeria and Letterwood](6.3a-grades-3-4-math-english.md) | 1–2 weeks | A second path of 10 grade 3–4 lessons in each world, shown as map tabs next to grades 1–2, both open from the start. New quests and a Champion badge per world. | 6.2 |
| 6.3b | [Grades 3–4 for Sproutspire and Atlas Isles](6.3b-grades-3-4-science-geography.md) | 1–2 weeks | The same for Science and Geography & History. | 6.3a |
| 6.6 | Coding World | 2 weeks | Sequencing, loops and conditions through puzzle activities. Likely needs a new `block_sequence` activity type. | 4.5 |
| 6.7 | Life Skills World | 1–2 weeks | Feelings, healthy habits, safety, money and time management. | 4.5 |
| 6.8 | Grades 5–6 content | 2–3 weeks | Extend all worlds to grades 5–6, likely with harder activity types (multi-step, word problems). | 6.3 |

Removed on 2026-12-19, when the game dropped accounts and the parent area: 6.4 Admin portal, 6.5 Parent dashboard and 6.9 Full offline sync (the phone now keeps all progress, so there is nothing to sync).

## Idea backlog

Add ideas from players and beta testers here:

-
