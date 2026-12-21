# BrainQuest Kids content guide

Everything a child plays (worlds, lessons, activities, quests, badges and avatars) is JSON. Since Phase 6.7c its master copy is in MongoDB Atlas; the files in this folder are a working copy that git ignores. Git keeps only `manifest.json`, `schema/`, `scripts/`, `global/word-rules.json` and `sample/` (a small copy for the automated tests). You don't need to write code to change content: download it, edit the JSON, check it and publish it, from `api/` (it needs the database connection in `api/.env`):

```powershell
cd api
npm run content -- pull
# edit the files in content/
cd ..; npm run validate-content
cd api; npm run content -- publish --note "What changed"
```

Nothing to commit. To change a question, a lesson's title or goal, or the text and numbers of a world, quest, badge or skill name, the **content editor** in the owner's dashboard is easier (see `api/README.md`). To get the content without the database (for example on a new computer), `npm run content:fetch` downloads it from the API in `app/.env`.

After **adding, renaming or removing** a lesson file, a world or an asset, also run `npm run content:index`, so the app bundles the new file list (`app/src/content/packs.generated.js`). The checker reports an error if you forget. Adding lessons or worlds needs a new app build.

The checker lists every problem with the file, the activity and what's wrong, for example:

```
✖ 1 error(s):
  content/packs/numeria/lessons/numeria.l01.json  activity numeria.l01.a02
    is missing required field "prompt"
```

**Errors** must be fixed. **Warnings** are things that work but look unfinished (for example, a quest that needs 3 lessons when the world only has 1 so far).

---

## Folder layout

```
content/
  manifest.json              Which worlds to load, in world-select order (in git)
  sample/                    A small copy of the content for the tests (in git)
  global/
    achievements.json        All badges
    avatars.json             Starter avatars
    skills.json              A friendly name for each skill tag
    assets/                  Images for the files above
  packs/
    numeria/                 One folder per world (folder name = world ID)
      world.json             Name, guide, colors, and the lessons on the map
      quests.json            The world's quests
      lessons/
        numeria.l01.json     One file per lesson (file name = lesson ID)
      assets/                Images and sounds for this world
  schema/                    The rules the checker uses (developers only)
  scripts/                   The checker itself (developers only)
```

## IDs

IDs connect everything and **must never change once a version is released**, because progress saved on phones (and the anonymous play results on our server) points to them.

| Thing | Format | Example |
|---|---|---|
| World | `<world>` | `numeria` |
| Lesson | `<world>.l<two digits>` | `numeria.l04` |
| Activity | `<lesson>.a<two digits>` | `numeria.l04.a07` |
| Quest | `<world>.q<number>` | `numeria.q2` |
| Badge | `ach.<name>` | `ach.first-light` |
| Avatar | `avatar.<name>` | `avatar.fox` |
| Skill tag | `<subject>.<skill>` | `math.addition-10` |

Use lowercase letters, numbers and dashes only. IDs *inside* one activity (choice IDs, item IDs, pair IDs) follow the same rule and only need to be unique within that activity.

## Adding a lesson

1. Copy an existing lesson file in `lessons/`, e.g. `numeria.l01.json` → `numeria.l02.json`.
2. Change `id` to match the file name, and renumber every activity ID (`numeria.l02.a01`, `numeria.l02.a02`, ...).
3. Add the lesson to `lessons` in `world.json`, with its map position. `x` and `y` go from 0 to 1: `x: 0` is the left edge, `y: 1` is the bottom.
4. Bump `version` in `world.json` (e.g. `0.1.0` → `0.2.0`).
5. Run `npm run validate-content`.

### Lesson fields

| Field | What it is |
|---|---|
| `title` | Short name on the map, e.g. "Counting to 20" (max 40 characters) |
| `goal` | One friendly sentence the guide says in the intro. It's read aloud. |
| `grade` | 1–6 |
| `skillTags` | Every skill the lesson practises. Include every tag used by its activities, so they can be grouped correctly. |
| `estimatedMinutes` | Usually 5–8 |
| `activities` | **8–12** activities, easier ones first |

## Activities

### Fields every activity has

| Field | Required | What it is |
|---|---|---|
| `id` | ✓ | `<lesson>.a<nn>` |
| `type` | ✓ | `multiple_choice`, `drag_drop`, `matching` or `typing` |
| `prompt` | ✓ | `{ "text": "..." }`, the instruction. It's shown and read aloud. Add `"speech"` to read different words than are shown. |
| `stimulus` | | Something to look at, like a row of apples: `{ "text": "🍎 🍎 🍎" }` or `{ "image": "assets/apples-3.png" }` |
| `hint` | ✓ | What Pip says after the 2nd wrong try. Help the child think; don't give the answer away. |
| `explanation` | | Shown with the answer after the 3rd wrong try. Say *why*. |
| `skillTags` | ✓ | e.g. `["math.counting-20"]` |
| `difficulty` | ✓ | 1 easy, 2 medium, 3 hard (within the lesson's grade) |

**Tiles.** Anything shown to the child (choices, cards, items) is a *tile*: `{ "text": "..." }`, `{ "image": "assets/..." }`, or both. Add `"speech"` when the read-aloud should differ from the text, e.g. so it doesn't give away the answer, or to read 🍎 🍎 as "two apples". A stimulus, choice or matching card that is one lone symbol, like a clock 🕝 or a shape 🔺, is drawn at twice the size so it is easy to read.

**Read-aloud tip.** Everything is read aloud for children who can't read yet. Check that reading a choice out loud doesn't reveal the answer. In *"Which one is fifteen?"*, the choices use `"speech": "one five"` instead of saying "fifteen".

The 🔊 button reads the prompt, then the stimulus, then the multiple-choice choices in the order shown ("4, 5, or 6"). If every choice would sound the same (like `"speech": "this letter"` on each letter), the choices are skipped, because reading them adds nothing.

### `multiple_choice`

Tap the right answer from 2–4 choices. `answer` is the `id` of the right choice.

```json
{
  "id": "numeria.l01.a01",
  "type": "multiple_choice",
  "prompt": { "text": "How many apples are there?" },
  "stimulus": { "text": "🍎 🍎 🍎 🍎 🍎", "speech": "Count the apples." },
  "choices": [
    { "id": "c4", "text": "4" },
    { "id": "c5", "text": "5" },
    { "id": "c6", "text": "6" }
  ],
  "answer": "c5",
  "hint": "Touch each apple as you count it: one, two, three...",
  "explanation": "There are 5 apples: 1, 2, 3, 4, 5.",
  "skillTags": ["math.counting-20"],
  "difficulty": 1
}
```

The app shuffles the choices, so their order in the file doesn't matter.

### `drag_drop`

Three modes, picked with `mode`.

**`sort`**: drag each item into the right basket (2–3 `targets`, 2–8 `items`). Each item's `target` is the `id` of its basket.

```json
{
  "id": "letterwood.l01.a04",
  "type": "drag_drop",
  "mode": "sort",
  "prompt": { "text": "Put the big letters in one basket and the small letters in the other." },
  "targets": [
    { "id": "upper", "text": "Big letters" },
    { "id": "lower", "text": "Small letters" }
  ],
  "items": [
    { "id": "big-a", "text": "A", "target": "upper" },
    { "id": "small-g", "text": "g", "target": "lower" }
  ],
  "hint": "Big letters are tall. Small letters are shorter.",
  "skillTags": ["english.upper-lower-case"],
  "difficulty": 2
}
```

**`order`**: put 2–6 items in order. **List them in the correct order**; the app shuffles them.

```json
{
  "id": "numeria.l01.a04",
  "type": "drag_drop",
  "mode": "order",
  "prompt": { "text": "Put the numbers in order, smallest first." },
  "items": [
    { "id": "n1", "text": "1" },
    { "id": "n2", "text": "2" },
    { "id": "n3", "text": "3" }
  ],
  "hint": "Which number do you say first when you count?",
  "skillTags": ["math.number-order"],
  "difficulty": 1
}
```

**`count`**: drag a number of copies of one item into a target. `answer` is how many (1–20); `max` is how many copies are available (at least `answer`).

```json
{
  "id": "numeria.l01.a02",
  "type": "drag_drop",
  "mode": "count",
  "prompt": { "text": "Put 7 stars in the basket." },
  "item": { "text": "⭐", "speech": "star" },
  "target": { "text": "🧺", "speech": "basket" },
  "answer": 7,
  "max": 10,
  "hint": "Count out loud each time you drop a star.",
  "skillTags": ["math.counting-20"],
  "difficulty": 1
}
```

### `matching`

Connect 2–5 pairs. Write each pair together; the app shuffles the right-hand side.

```json
{
  "id": "letterwood.l01.a02",
  "type": "matching",
  "prompt": { "text": "Match each big letter to its small letter." },
  "pairs": [
    { "id": "a", "left": { "text": "A" }, "right": { "text": "a" } },
    { "id": "m", "left": { "text": "M" }, "right": { "text": "m" } }
  ],
  "hint": "Big and small letters share a name.",
  "skillTags": ["english.upper-lower-case"],
  "difficulty": 1
}
```

### `typing`

Type a short answer. `input` is `"number"` (shows a big number pad; answers must be digits) or `"text"` (shows the keyboard).

```json
{
  "id": "letterwood.l01.a06",
  "type": "typing",
  "input": "text",
  "prompt": { "text": "Type the letter that comes after A." },
  "answer": "B",
  "maxLength": 1,
  "hint": "A, ... what's next in the alphabet song?",
  "skillTags": ["english.alphabet-order"],
  "difficulty": 2
}
```

| Field | What it is |
|---|---|
| `answer` | The correct answer |
| `accept` | Other answers that also count, e.g. `["colour"]` next to `"color"` |
| `caseSensitive` | Default `false`, so "B" and "b" both count |
| `maxLength` | Longest answer allowed (keeps the input box small) |

Extra spaces before and after are always ignored.

## Quests (`quests.json`)

```json
{
  "id": "numeria.q1",
  "worldId": "numeria",
  "title": "Light the Counting Caves",
  "story": "Hoo-hoo! The Fog of Forgetting has dimmed my caves. Can you light up three crystals?",
  "completeText": "Wonderful! The Counting Caves are glowing again!",
  "goal": { "type": "complete_lessons", "count": 3 },
  "rewards": { "xp": 50 }
}
```

| Goal `type` | Meaning |
|---|---|
| `complete_lessons` + `count` | Finish N different lessons in this world |
| `earn_stars` + `count` | Have N stars in this world (best stars per lesson) |
| `perfect_lessons` + `count` | Get 3 stars on N lessons in this world |
| `complete_world` | Finish every lesson in this world |

The standard reward is 50 XP (GDD §10).

## Badges (`global/achievements.json`)

```json
{
  "id": "ach.star-collector",
  "name": "Star Collector",
  "description": "You have 25 stars!",
  "hint": "Earn 25 stars in total.",
  "emoji": "⭐",
  "rule": { "type": "stars_total", "count": 25 }
}
```

| Rule `type` | Counts |
|---|---|
| `lessons_completed` | Different lessons finished |
| `stars_total` | Total best stars across all lessons |
| `perfect_lessons` | Lessons with 3 stars |
| `days_played` | Different days played (not a streak: missing a day never resets it) |
| `level_reached` | Player level |
| `worlds_played` | Different worlds with at least one finished lesson |
| `retry_success` | Activities answered right on the 3rd try |
| `world_completed` + `worldId` | Every lesson in that world finished (no `count`) |

A badge gives no XP: the badge is the reward. `hint` is what the locked badge shows, so make it say how to earn it. `emoji` is how the badge looks until drawn art arrives (Phase 4.5).

## Skill names (`global/skills.json`)

```json
{ "tag": "math.counting-20", "name": "Counting to 20" }
```

Every skill tag a lesson or activity uses needs a name here: for the owner's statistics (Phase 6.0b). The checker fails if one is missing and warns about names no activity uses. Write names anyone understands without knowing the curriculum.

## Images and sounds

Put files in the `assets/` folder next to the file that uses them (`packs/<world>/assets/` or `global/assets/`) and refer to them as `assets/<name>.png`. The checker reports any file that's missing. Accepted: `png`, `jpg`, `webp`, `svg` (images), `mp3`, `m4a`, `wav` (sounds), `json` (Lottie animations).

## Publishing changes (Phases 6.7a–6.7c)

The master copy of everything here is in MongoDB Atlas, and phones download changes without a new app build. The easiest way to change a question, a world, a quest, a badge or a skill name is the **content editor** in the owner's dashboard (`/dashboard/questions`, see `api/README.md`). After changing files here instead, publish them from `api/` (it needs the database connection in `api/.env`):

```
cd api
npm run content -- publish --dry-run     # what would change
npm run content -- publish --note "Fix the hint in numeria.l03"
```

Publishing runs `npm run validate-content` first and stops on any error. It also stops if Atlas is ahead of `content/` (edits made in the editor): run `npm run content -- pull` first, which brings them into `content/`. Only what differs from Atlas goes out, as one new release. Nothing to commit: app builds download the content from the API. `npm run content -- status` shows the last releases, and `npm run content -- rollback <release>` brings everything back to how it was then.

What can change this way (Phase 6.7c):

- **Lessons:** their questions, title and goal. A question's ID stays the same for a fix (a typo, clearer wording, a better hint); a really different question gets a new ID, so the dashboard's numbers stay clean. Keep 10 questions per lesson.
- **Worlds:** name, description, guide text, colors and where each lesson sits on the map. Not which lessons or paths a world has.
- **Quests and badges:** their text, goals, rules and XP. Keep their IDs and don't add or remove any, so what a child has earned stays earned.
- **Skill names and avatars:** names any time. A new avatar, guide or world needs its art in a new app build.

Phones check every download and keep their own copy of anything that breaks these rules.

### Words a world avoids

`global/word-rules.json` lists words and phrases a world's lessons must not use, checked in every text a child sees or hears (whole words, any capitals). Hearthvale keeps to gentle topics: no strangers, emergencies, secrets, money, body talk, or questions about the child's own home and family. The checker, the publish script and the editor all refuse a lesson that uses one.

## Before you finish

- [ ] `npm run validate-content` shows no errors (run `npm run content:index` first if you added or removed files)
- [ ] Every answer has been checked by a person
- [ ] Reading each activity aloud doesn't give away the answer
- [ ] Hints help without giving the answer
- [ ] The world's `version` is bumped
- [ ] Changes are published (`cd api && npm run content -- publish`)
