# BrainQuest Kids: Game Design Document

**Version:** 1.1 · **Status:** ✅ Approved (2026-12-17), simplified 2026-12-19 · **Scope:** MVP, with the full vision in the appendix

Decisions made during review are recorded in [section 14](#14-decisions-log). Update this document and the log whenever a design decision changes.

---

## 1. Vision

BrainQuest Kids is an adventure game where learning *is* the adventure. Children explore magical worlds, help characters and restore lost light by solving short, well-designed learning activities. Families get a safe, ad-free app that opens straight into play: no accounts, no sign-up.

### Design pillars

1. **Learning is the gameplay.** Every activity teaches or practises a real skill. There are no filler mini-games between lessons.
2. **Always encouraging.** Mistakes lead to hints, never to punishment. There are no lives, timers or "game over" screens.
3. **Short, satisfying sessions.** A lesson takes 5–8 minutes. Something rewarding happens at least every minute.
4. **Trust for families.** No ads, no in-app purchases, no accounts, no tracking, no manipulative design.

## 2. Audience

| | MVP | Full vision |
|---|---|---|
| Ages | 6–8 | 6–12 |
| Grades | 1–2 | 1–6 |
| Reading level | Early readers: every prompt has read-aloud | Independent readers from grade 3 |
| Who installs it | A family, from an APK link (stores later) | A family (school use later, maybe) |

**Assumptions about players aged 6–8:**
- Many can't read instructions fluently, so every instruction can be heard and is backed by a picture or demonstration.
- Fine motor control is still developing, so tap targets are large (at least 48×48 dp, preferably 64) and drags are forgiving.
- Attention span is short, so lessons are short and progress is always visible.

## 3. Story and setting

**The Realm of Lumina.** Each world in the realm is lit by *Knowledge Crystals*. The *Fog of Forgetting* has drifted in and dimmed them. The child is a new **Quester**, chosen to bring the light back.

- Each lesson node on a world map is a dim crystal. Finishing the lesson relights it, and the fog on the map retreats a little.
- Each world has a **guide character** who introduces lessons, gives quests and cheers the child on.
- **Pip**, a small glowing lantern sprite, travels with the child everywhere. Pip acts as the overall mascot and the hint giver ("Psst! Try counting the apples one by one.").

The story is light: one or two lines of dialog per lesson and a short scene when a quest is finished. It gives a reason to keep going without slowing down learning.


## 4. Worlds (MVP)

| | Math World | English World | Science World (Phase 6.1) | Geography & History World (Phase 6.2) | Life Skills World (Phase 6.4) |
|---|---|---|---|---|---|
| Name | **Numeria** | **Letterwood** | **Sproutspire** | **Atlas Isles** | **Hearthvale** |
| Setting | Glowing crystal caves and a number forest where trees grow in counted rows | A storybook forest with talking books, letter-shaped trees and rhyming rivers | A giant sprouting tree-tower full of greenhouses, weather vanes and little gadgets | A ring of little islands, each a different land, joined by rope bridges and boats | A cozy village of round-door cottages, gardens and a clock tower |
| Guide | **Professor Hoot**, a clever owl who loves patterns | **Scribble**, a cheerful fox with a quill | **Bramble**, a curious hedgehog scientist with goggles | **Pebble**, an old sea turtle explorer with a map and a spyglass, who has seen the whole world and remembers long ago | **Clover**, a kind, calm badger who looks after the village |
| Lessons | 30: grades 1–2, 3–4 (Phase 6.3a) and 5–6 (Phase 6.5a) | 30: grades 1–2, 3–4 (Phase 6.3a) and 5–6 (Phase 6.5a) | 30: grades 1–2, 3–4 (Phase 6.3b) and 5–6 (Phase 6.5b) | 30: grades 1–2, 3–4 (Phase 6.3b) and 5–6 (Phase 6.5b) | 30: grades 1–2, 3–4 (Phase 6.4b) and 5–6 (Phase 6.5c) |
| Quests | 9 | 9 | 9 | 9 | 9 |

All worlds are open from the start. The child chooses where to go. Sproutspire came after the MVP, in Phase 6.1, Atlas Isles in Phase 6.2 and Hearthvale in Phase 6.4.

### Paths (Phase 6.3a)

A world can have more than one **path** of 10 lessons, one per pair of grades. Every world has three: **Grades 1–2**, **Grades 3–4** and **Grades 5–6** (Phases 6.5a–6.5c), shown as tabs at the top of the map (with three tabs the labels are a little smaller, to fit a phone). All paths are open from the start, so an older child never has to replay grade 1 first, and each lesson unlocks the next one within its own path. The phone remembers the last tab per world. A world with one path shows no tabs. Each path has its own quests and its own badge; the world card shows the world's stars and one line per path ("Grades 3–4: 2 of 10 lit"). Numeria and Letterwood got their grade 3–4 paths in Phase 6.3a, Sproutspire and Atlas Isles in Phase 6.3b, Hearthvale in Phase 6.4b. Grades 5–6 come in Phase 6.5a (Numeria and Letterwood), 6.5b (Sproutspire and Atlas Isles) and 6.5c (Hearthvale).

### Who plays

One player per phone. The app opens straight on **Choose a world**: there is no welcome screen, sign-up, log-in or "Who's playing?". A new player is called **Quester** with a starter avatar; both can be changed in Settings. Progress is saved on the phone (section 13).

### Lesson topics

**Numeria (Math):** counting to 20 · counting to 100 · comparing numbers · addition within 10 · subtraction within 10 · addition within 20 · subtraction within 20 · shapes · telling time (hours and half hours) · money basics

**Letterwood (English):** letter recognition · letter sounds (as the first sounds of words) · CVC words · sight words 1 · sight words 2 · rhyming words · simple sentences · nouns and verbs · short reading comprehension · spelling simple words

**Sproutspire (Science):** living and non-living things · what plants need · animal homes · animal groups · the five senses · materials · solids, liquids and gases · weather and seasons · pushes and pulls · day, night and the sky

**Atlas Isles (Geography & History):** reading maps · directions · land and water · continents and oceans · where people live · community helpers · famous places · then and now · long ago and today (days, past and future) · around the world (greetings, foods, clothes)

**Hearthvale (Life Skills, Phase 6.4):** naming feelings · calm-down tricks · being a good friend · healthy food · keeping clean · sleep and moving our bodies · staying safe · asking a grown-up for help · needs, wants and saving · routines and time. Confirmed 2026-12-19.

Hearthvale is gentle and worldwide: every feeling is OK to have, and the lessons are about what we do with them. Money has no currency or coins (needs and wants, saving up, choosing). Safety stays practical (roads, hot and sharp things, getting lost, telling a trusted grown-up), with no emergency numbers, since they differ by country, and no stranger-danger scares. Nothing is about bodies or abuse, and no activity asks about the child, their family or their home.

Atlas Isles uses a worldwide mix of examples: landmarks from every continent, and no country-specific holidays, money, emergency numbers, politics, wars or religion (confirmed 2026-12-19).

Both topic lists were confirmed on 2026-12-18 (Phases 3.3 and 4.1).

**Numeria, grades 3–4 (Phase 6.3a):** place value to 10,000 · adding and taking away to 1,000 (with regrouping) · multiplying as equal groups · times tables (2, 3, 4, 5, 10) · dividing as sharing · fractions (halves, thirds, quarters) · comparing fractions · measuring (cm, m, g, kg, mL, L) · time to the minute and how long · area and perimeter. Word problems sit inside the lessons. Metric units only and no money, because money differs by country.

**Letterwood, grades 3–4 (Phase 6.3a):** prefixes and suffixes · synonyms and antonyms · homophones · plurals · past tense verbs · adjectives and adverbs · punctuation (capitals, question marks, commas, apostrophes) · compound words and contractions · main idea and details (short passages) · story detective (sequence and clues). Sound-alike words are spelled out by read-aloud.

**Sproutspire, grades 3–4 (Phase 6.3b):** life cycles (plants, frogs, butterflies) · food chains · habitats and adaptations · the human body (bones, muscles, heart, lungs) · changing states (melting, freezing, evaporating) · the water cycle · forces and magnets · light and sound · simple circuits · Sun, Moon and planets. Temperatures in °C.

**Atlas Isles, grades 3–4 (Phase 6.3b):** map grids and scale · the equator and hemispheres · climate zones · record-breaking places (highest mountain, longest rivers, biggest hot desert) · natural resources and caring for them · countries and capitals · timelines (decades, centuries) · Ancient Egypt (pyramids, the Nile, hieroglyphs) · great inventions (the wheel, printing, the telephone) · journeys and explorers (the first flight, the poles, Everest, the Moon landing). The same worldwide mix and the same topics left out as grades 1–2; Ancient Egypt sticks to daily life, building and writing.

**Hearthvale, grades 3–4 (Phase 6.4b):** mixed feelings and empathy · handling worry and frustration · solving disagreements · teamwork and respect · balanced meals · healthy habits (sleep, exercise, screen balance) · safety at home and outside (fire, water and sun) · being safe online · money choices (earning, budgets, saving goals, no currency) · planning my time. The same gentle rules as grades 1–2; online safety names what stays private (a home address, passwords) only to teach that it stays private.

All five grade 3–4 lists were confirmed on 2026-12-19.

**Numeria, grades 5–6 (Phase 6.5a):** big numbers and rounding (to millions) · multiplying bigger numbers · long division · order of operations · equivalent fractions and simplifying · adding and subtracting fractions · decimals · percentages · area, perimeter and volume · ratios and multi-step word problems. Metric units, and prices without a currency.

**Letterwood, grades 5–6 (Phase 6.5a):** Greek and Latin roots · figurative language (similes, metaphors, idioms) · tricky words (its/it's, your/you're, than/then, affect/effect) · verb tenses · conjunctions and complex sentences · commas, quotation marks and colons · fact and opinion · main idea and summarizing · point of view and the narrator · formal and informal writing.

**Sproutspire, grades 5–6 (Phase 6.5b):** cells · body systems (digestion, breathing, blood) · ecosystems and food webs · classifying living things (vertebrates, invertebrates) · atoms, elements and mixtures · physical and chemical changes · forces and motion (gravity, friction, balanced forces) · energy and electric circuits · Earth's layers, rocks and the rock cycle · the Solar System and space.

**Atlas Isles, grades 5–6 (Phase 6.5b):** latitude and longitude · time zones · plate tectonics (earthquakes, volcanoes, mountains) · biomes of the world · population and cities · trade and how goods travel · early civilizations (Mesopotamia, Indus Valley, Ancient China, Maya) · ancient Greece and Rome (ideas, buildings, inventions) · timelines, BCE and CE · primary and secondary sources. The same worldwide rules as Atlas Isles' other paths: no wars, religion or politics.

**Hearthvale, grades 5–6 (Phase 6.5c):** growth mindset · handling stress and big changes · peer pressure (saying no kindly) · standing up for others · reading food labels · looking after your growing body (sleep, water, posture) · real or fake online · kind online and screen balance · smart shopping (comparing prices and value, no currency) · setting goals and making a plan. The same gentle rules as grades 1–4, with no body talk.

The Numeria and Letterwood grade 5–6 lists were confirmed on 2026-12-19, the other three on 2026-12-20. They use the same five activity types: word problems and multi-step questions are a story in the prompt, and reading passages sit above the question.

## 5. Core game loop

```mermaid
flowchart LR
    B[Choose a world] --> C[World map]
    C --> D[Tap a crystal node]
    D --> E[Lesson: 8–12 activities]
    E --> F[Results: stars]
    F --> G[Rewards: XP, level-up]
    G --> H{Quest or achievement done?}
    H -- yes --> I[Celebration + bonus]
    H -- no --> J[Next node unlocks]
    I --> J
    J --> C
```

**In words:** pick a crystal on the map → play a short lesson → earn stars and XP → watch the crystal light up and the next one unlock → now and then finish a quest or win a badge → pick the next crystal.

### Reward rhythm

| How often | What the child gets |
|---|---|
| Every activity (~30–40 s) | Instant feedback: sparkle and sound on correct, gentle encouragement on wrong |
| Every lesson (~5–8 min) | Stars, XP bar filling, crystal relit, next node unlocked |
| Every 1–2 lessons | A level-up (early on) |
| Every 3–4 lessons | A quest step or achievement |

### Session shape

A typical session is **2–3 lessons (10–20 minutes)**. After about 20 minutes of play, Pip suggests a break at the next lesson end ("Great questing! Time to rest your eyes?"). The child can carry on; it's a nudge, not a lock.

## 6. Lessons and activities

### Lesson structure

1. **Intro** (10–15 s): the guide states the goal in one sentence, read aloud.
2. **Activities**: 8–12, mixed types, gently increasing in difficulty within the lesson.
3. **Results**: stars and a short message from the guide.
4. **Rewards**: XP, level-up if any.

### Activity types (MVP)

| Type | Example (Math) | Example (English) |
|---|---|---|
| Multiple choice | "How many apples?" (pick 7) | "Which word starts with B?" |
| Drag and drop | Drag 3 + 2 stars into the basket | Put the words in sentence order |
| Matching | Match the clock to the time | Match the word to its picture |
| Typing | Type the answer to 8 − 3 | Spell "cat" |

### Mistakes, hints and help

| Try | What happens |
|---|---|
| 1st wrong | Gentle shake, "Not quite. Try again!" |
| 2nd wrong | Pip gives the hint written for that activity |
| 3rd wrong | The correct answer is shown and explained, then the child moves on |

- No lives, no timers, no losing progress.
- Read-aloud (🔊) is available on every prompt and answer choice.

### Stars per lesson

Stars are based on **first-try accuracy**: activities answered correctly on the first try, divided by the number of activities.

| Stars | First-try accuracy |
|---|---|
| ⭐⭐⭐ | 90% or more |
| ⭐⭐ | 70–89% |
| ⭐ | Lesson completed (any score) |

Finishing a lesson always earns at least one star, so every child can always move forward. The best star count per lesson is kept; replaying can only raise it.

## 7. Progression

### Unlocking

- **Within a world:** the next node unlocks when the previous one has at least 1 star (i.e. it's been completed). In a world with two paths, each path unlocks on its own, and the first lesson of every path is open.
- **Between worlds:** every world is open from the start.

### XP and levels

XP needed to go from level L to L+1 is **100 + 50 × (L − 1)**.

| Level | XP for this level | Total XP to reach it |
|---|---|---|
| 1 | — | 0 |
| 2 | 100 | 100 |
| 3 | 150 | 250 |
| 4 | 200 | 450 |
| 5 | 250 | 700 |
| 6 | 300 | 1,000 |
| 7 | 350 | 1,350 |
| 8 | 400 | 1,750 |
| 9 | 450 | 2,200 |
| 10 | 500 | 2,700 |
| 11 | 550 | 3,250 |
| 12 | 600 | 3,850 |

The curve continues the same way, with no level cap. Each level-up has a celebration.

## 8. Rewards

XP is the only reward to collect. There are no coins, shop or items (decision 10).

### Rewards table

| Action | XP |
|---|---|
| Activity correct on 1st try | 10 |
| Activity correct on 2nd or 3rd try | 5 |
| Activity answer revealed | 2 |
| Lesson completed (first time) | 20 |
| Lesson replayed | 10 |
| Quest completed | 50 |

Badges give no XP: the badge is the reward.

### Example: a perfect first run of a 10-activity lesson

- 10 activities × 10 XP = 100 XP
- Lesson completed = 20 XP
- **Total: 120 XP**

### What the five worlds give in total

| Source | XP |
|---|---|
| 150 lessons, average run (8 of 10 first try, 2 stars: 110 XP each) | 16,500 |
| 150 lessons, perfect (120 XP each) | 18,000 |
| 45 quests | 2,250 |
| **Total, average play with no replays** | **18,750 (level 26)** |
| **Total, perfect play with no replays** | **20,250 (level 28)** |

So finishing every path of all five worlds puts a player at about **level 26–28** (the grade 1–2 paths alone: about level 15–16), with level-ups after nearly every lesson at the start and every 2–3 lessons near the end. Replaying a lesson gives the replay XP and can raise its stars.

## 9. Character

- **Starter avatars:** 8 to choose from in Settings, in a mix of looks so every child can find one that feels like them: **4 human kids** (varied skin tones, hair and styles) and **4 animal characters**.
- The avatar appears on the map and the HUD, with the player's name.
- There are no outfits, items or shop (decision 10).

## 10. Quests

A quest is a small goal across several lessons, given by a world's guide with a line of story.

| Quest type | Rule |
|---|---|
| `complete_lessons` | Finish N specific lessons |
| `earn_stars` | Earn N stars in a world |
| `complete_world` | Finish every lesson of a path |
| `perfect_lessons` | Get 3 stars on N lessons |

### MVP quests

**Numeria**
1. *Light the Counting Caves* — complete the first 3 lessons.
2. *Hoot's Star Collection* — earn 15 stars in Numeria.
3. *Master of Numeria* — complete all 10 Numeria lessons.

**Letterwood**
1. *Wake the Sleeping Letters* — complete the first 3 lessons.
2. *Scribble's Perfect Pages* — get 3 stars on 3 Letterwood lessons.
3. *Keeper of Letterwood* — complete all 10 Letterwood lessons.

**Sproutspire** (Phase 6.1)
1. *Wake the Greenhouse* — complete the first 3 lessons.
2. *Bramble's Lab Notes* — get 3 stars on 3 Sproutspire lessons.
3. *Keeper of Sproutspire* — complete all 10 Sproutspire lessons.

**Atlas Isles** (Phase 6.2)
1. *Light the Lighthouse* — complete the first 3 lessons.
2. *Pebble's Map Book* — get 3 stars on 3 Atlas Isles lessons.
3. *Keeper of Atlas Isles* — complete all 10 Atlas Isles lessons.

**Hearthvale** (Phase 6.4)
1. *Light the Lanterns* — complete the first 3 lessons.
2. *Clover's Kindness Jar* — get 3 stars on 3 Hearthvale lessons.
3. *Keeper of Hearthvale* — complete all 10 Hearthvale lessons.

**Grades 3–4 paths** (Phases 6.3a, 6.3b and 6.4b). These count only the lessons of the grade 3–4 path; the quests above count the grade 1–2 path, as before.
- **Numeria:** *The Crystal Vault* — complete 3 lessons · *Hoot's Star Map* — earn 15 stars · *Champion of Numeria* — complete all 10 lessons.
- **Letterwood:** *The Tricky Word Trail* — complete 3 lessons · *Scribble's Big Book* — earn 15 stars · *Champion of Letterwood* — complete all 10 lessons.
- **Sproutspire:** *The Secret Lab* — complete 3 lessons · *Bramble's Star Chart* — earn 15 stars · *Champion of Sproutspire* — complete all 10 lessons.
- **Atlas Isles:** *The Far Islands* — complete 3 lessons · *Pebble's Treasure Map* — earn 15 stars · *Champion of Atlas Isles* — complete all 10 lessons.
- **Hearthvale:** *The Lantern Festival* — complete 3 lessons · *Clover's Recipe Book* — earn 15 stars · *Champion of Hearthvale* — complete all 10 lessons.

**Grades 5–6 paths** (Phases 6.5a–6.5c).
- **Numeria:** *The Starlight Library* — complete 3 lessons · *Hoot's Grand Puzzle* — earn 15 stars · *Legend of Numeria* — complete all 10 lessons.
- **Letterwood:** *The Hidden Library* — complete 3 lessons · *Scribble's Masterpiece* — earn 15 stars · *Legend of Letterwood* — complete all 10 lessons.
- **Sproutspire:** *The Giant Microscope* — complete 3 lessons · *Bramble's Big Discovery* — earn 15 stars · *Legend of Sproutspire* — complete all 10 lessons.
- **Atlas Isles:** *The Ancient Harbor* — complete 3 lessons · *Pebble's Grand Atlas* — earn 15 stars · *Legend of Atlas Isles* — complete all 10 lessons.
- **Hearthvale:** *The Harvest Fair* — complete 3 lessons · *Clover's Village Garden* — earn 15 stars · *Legend of Hearthvale* — complete all 10 lessons.

The guide on the map gives the quests of the tab that is open. Each quest gives 50 XP.

## 11. Achievements (MVP)

| # | Badge | How to earn it |
|---|---|---|
| 1 | First Light | Complete your first lesson |
| 2 | Shining Star | Get 3 stars on any lesson |
| 3 | Star Collector | Earn 25 stars in total |
| 4 | Star Hoarder | Earn 50 stars in total |
| 5 | Never Give Up | Get a question right after 2 wrong tries |
| 6 | Explorer | Play a lesson in two different worlds |
| 7 | Level 5 | Reach level 5 |
| 8 | Level 10 | Reach level 10 |
| 9 | Perfect Five | Get 3 stars on 5 lessons |
| 10 | Three-Day Quester | Play on 3 different days |
| 11 | Numeria Hero | Complete all Numeria lessons |
| 12 | Letterwood Hero | Complete all Letterwood lessons |
| 13 | Sproutspire Hero | Complete all Sproutspire lessons (Phase 6.1) |
| 14 | Atlas Isles Hero | Complete all Atlas Isles lessons (Phase 6.2) |
| 15 | Numeria Champion | Complete every Grades 3–4 lesson in Numeria (Phase 6.3a) |
| 16 | Letterwood Champion | Complete every Grades 3–4 lesson in Letterwood (Phase 6.3a) |
| 17 | Sproutspire Champion | Complete every Grades 3–4 lesson in Sproutspire (Phase 6.3b) |
| 18 | Atlas Isles Champion | Complete every Grades 3–4 lesson in Atlas Isles (Phase 6.3b) |
| 19 | Hearthvale Hero | Complete all Hearthvale lessons (Phase 6.4) |
| 20 | Hearthvale Champion | Complete every Grades 3–4 lesson in Hearthvale (Phase 6.4b) |
| 21 | Numeria Legend | Complete every Grades 5–6 lesson in Numeria (Phase 6.5a) |
| 22 | Letterwood Legend | Complete every Grades 5–6 lesson in Letterwood (Phase 6.5a) |
| 23 | Sproutspire Legend | Complete every Grades 5–6 lesson in Sproutspire (Phase 6.5b) |
| 24 | Atlas Isles Legend | Complete every Grades 5–6 lesson in Atlas Isles (Phase 6.5b) |
| 25 | Hearthvale Legend | Complete every Grades 5–6 lesson in Hearthvale (Phase 6.5c) |

The Hero badges count the grade 1–2 path, so badges earned before Phase 6.3a keep their meaning.

Locked badges show as silhouettes with a hint about how to earn them, and a progress bar where there is a count ("12 / 25"). A new badge pops up full screen with confetti (after quests, before a level-up). Until the drawn art in 4.5, each badge is an emoji on a gold medal. Badges are checked against everything done so far, so a badge added in a new version unlocks on the next lesson. "Played on N days" achievements count days played, **not consecutive streaks**, so missing a day never takes anything away.

## 12. Look and feel

### Art direction

- Bright, warm 2D art with rounded shapes and soft shading. Friendly, not babyish, so 8-year-olds don't feel it's "for little kids".
- Each world has its own color palette: Numeria in teal and purple crystal tones, Letterwood in forest greens and warm paper colors.
- Large, clear UI with rounded buttons, icons paired with words, and minimal text on screen.
- **Asset source:** a mix. Licensed asset packs form the base (UI, icons, backgrounds), with AI-generated art filling gaps, all kept in one consistent style. An illustrator may refine the key characters later.
- **MVP art (Phase 4.5):** the icon, splash, Pip, Professor Hoot, Scribble, clock faces and shapes are simple vector drawings made in code. Avatars, badges and map scenery are emoji until an art pack arrives.
- **3D look (Phase 6.8):** the HUD is a violet bar with raised, toy-like pieces: solid colors, a thick darker bottom edge and a soft highlight. The level badge, XP fill, star and avatar ring are gold. It is drawn in code, with no 3D engine. Other parts of the game can take the same style later.
- **World scenery (Phases 6.9a–6.9b):** each world's card and maps become the place described in section 4, drawn in code in the same style. Every map is in the morning for grades 1–2, at sunset for 3–4 and at night for 5–6, with thin mist over the part not reached yet. Numeria's path climbs from the number forest through crystal caves to a peak; Letterwood's crosses a river among letter trees to a giant open book; Sproutspire's winds up the trunk to the crown; Atlas Isles' runs over rope bridges from island to island; Hearthvale's goes through the village to the clock tower.
- **3D maps (tried in Phase 6.10a, dropped):** one Numeria map was tried as a real 3D toy diorama. The maps stay as described above. The backup to consider is fake depth: the same art in layers that shift while scrolling.

### Audio direction

- Short, satisfying sound effects for taps, correct answers, rewards, unlocks and level-ups.
- Calm, loopable background music per world, quiet enough not to distract.
- Prompts are read aloud with device text-to-speech for the MVP. Recorded guide voices are a post-MVP idea.
- Text-to-speech can't say a letter sound on its own, so letter sounds are taught through whole words ("Which picture starts like ball?").
- Where reading choices aloud would give the answer away ("Find the word *the*", spelling), the choices aren't read; rhyming choices are, because hearing them is the task.
- Music and sound effects have separate on/off switches, remembered on the phone.
- The MVP sounds and music are generated by our own script, so no licences are needed; a sound pack can replace them later.
- The app follows the phone's silent switch and never uses the microphone.

### Accessibility

- Read-aloud on every prompt and choice.
- Never rely on color alone (correct/wrong also uses icons and sound).
- Large tap targets and forgiving drag areas.
- A way out on every screen, for tablets and phones without a Back button: a round ← at the left of the top bar on the world map, Quests, Trophies and Settings (Phase 6.6). It goes back one screen, or to Choose a world when there is nothing to go back to. Lessons keep their own **Back** and **✕**.
- No time pressure anywhere.
- Supports the system text size within the layout's limits.

## 13. Child-safety, privacy and ethical design rules

These are rules for every phase, not features.

- No ads, no in-app purchases, no third-party analytics or tracking.
- No loot boxes or random rewards bought with anything.
- No "your streak will be lost!" pressure, no countdown offers, no guilt messages.
- No social features, chat, public profiles, leaderboards or rankings.
- No accounts: nobody signs up or logs in. The only personal thing a player enters is a name or nickname, and it never leaves the phone.
- The phone keeps all progress and the game works fully offline.
- In the background, the app sends **anonymous play results** to our own server, for the owner's statistics: a random install ID, lesson results (lesson, stars, first-try answers, time, date), level, quests, badges and the app version. Never the name, avatar, email, account or device details. Play never waits for the server.
- Players see **group numbers** on the world cards and lesson intros ("1,240 Questers have lit this crystal"), only from 10 players, never anything about one player (Phase 6.0b).
- Nothing in the app leaves it (no links out, no purchases), so no parental gate is needed.

## 14. Decisions log

| # | Question | Decision | Date |
|---|---|---|---|
| 1 | Names | Keep *Realm of Lumina*, *Pip*, *Numeria* / *Professor Hoot*, *Letterwood* / *Scribble* | 2026-12-17 |
| 2 | Avatars | Both: 4 human kids and 4 animal characters | 2026-12-17 |
| 3 | Art source | Mix: licensed asset packs as the base, AI-generated art for gaps, one consistent style | 2026-12-17 |
| 4 | Voices | Device text-to-speech for the MVP | 2026-12-17 |
| 5 | Reward pace | Keep the tables in sections 7 and 8; tune in Phase 5.3 with beta data | 2026-12-17 |
| 6 | Break nudge | Keep Pip's suggestion after about 20 minutes | 2026-12-17 |
| 7 | Language | English only for the MVP | 2026-12-17 |
| 8 | Letter sounds | Taught through the first sounds of whole words, with text-to-speech; no recorded audio | 2026-12-18 |
| 9 | Science World | *Sproutspire* with *Bramble* the hedgehog; 10 grade 1–2 topics; a hero badge, and Explorer's rule stays at two worlds | 2026-12-19 |
| 10 | A simpler game | No parents, accounts or profiles: one player per phone, opening on Choose a world, with the name and avatar in Settings. No coins, shop, outfits or quest items; XP, levels, stars, quests (XP only) and badges (no reward) stay. Progress lives on the phone (SQLite). Anonymous play results go to our API and MongoDB Atlas for the owner's dashboard; players see group numbers only. Everyone starts fresh (Phase 6.0a) | 2026-12-19 |
| 11 | Geography & History World | *Atlas Isles* with *Pebble* the sea turtle; 10 grade 1–2 topics with worldwide examples; a hero badge | 2026-12-19 |
| 12 | Grades 3–4 | A second path per world, as map tabs, both open from the start; the last tab is remembered. Numeria and Letterwood first (6.3a), Sproutspire and Atlas Isles next (6.3b, topics confirmed 2026-12-19). 3 new quests and a Champion badge per world; the old quests and Hero badges stay with grades 1–2. Read-aloud unchanged | 2026-12-19 |
| 13 | Life Skills World | *Hearthvale* with *Clover* the badger; 10 grade 1–2 topics, gentle and worldwide (no currency, emergency numbers or scares; nothing about bodies or the child's own life); a hero badge; grades 3–4 in 6.4b | 2026-12-19 |
| 14 | Grades 5–6 | A third path per world in three parts (6.5a Numeria and Letterwood, 6.5b Sproutspire and Atlas Isles, 6.5c Hearthvale) with the existing activity types; a Legend badge per world | 2026-12-19 |
| 15 | Back button | A round ← in the top bar of every screen but Choose a world and the lessons, for tablets and phones without a Back button; no Home button | 2026-12-20 |
| 16 | Changing questions | Questions and each lesson's title and goal can change at any time without a new app build: they live in MongoDB Atlas and phones download the changes (Phase 6.7a), with an editor in the owner's dashboard next (6.7b). 10 questions per lesson; a fix keeps a question's ID, a different question gets a new one. Stars and progress stay as they are | 2026-12-21 |
| 17 | Question editor | The owner changes questions, titles and goals from the dashboard on a computer or tablet, previews them, and publishes or rolls back without the repo (Phase 6.7b). Hearthvale's gentle-words list is a checked file (`content/global/word-rules.json`) | 2026-12-21 |
| 18 | All content in Atlas | Worlds, quests, badges, skill names and avatars join the lessons in MongoDB Atlas (Phase 6.7c): their text and numbers can change without a new app build. Quests and badges keep their IDs, so what a child has earned stays earned; a new world, guide or avatar still needs an app build for its art | 2026-12-21 |
| 19 | Editing worlds, quests and badges | The owner changes a world's name, guide text, colors and path names, each quest's words, goal and XP, each badge's words, emoji and number, and skill names from the dashboard (Phase 6.7d). Quests and badges keep their kind of goal, so earned stays earned; Hearthvale's gentle words cover its world and quest text too | 2026-12-21 |
| 20 | 3D HUD | A 3D-looking violet top bar with the same information as before, drawn in code; the star counts up when a child returns with new stars (Phase 6.8) | 2026-12-23 |
| 21 | Worlds as real places | Illustrated scenery drawn in code for each world's card and maps, with morning, sunset and night for the three paths and thin mist over what isn't reached yet. Numeria first (6.9a), the others once its style is approved (6.9b) | 2026-12-23 |
| 22 | Trying real 3D maps | A trial of one Numeria map in real 3D, with flat names, stars and buttons (Phase 6.10a). The maps go 3D only if it is fast enough on two phones and a child prefers it; today's maps would stay as the fallback. Lessons stay flat | 2026-12-26 |
| 23 | No 3D maps | The trial (Phase 6.10a) ended with 3D dropped: today's maps stay. A child preferred 3D, but its speed was not measured and no cheaper phone was tested. Fake depth is the backup to consider | 2026-12-26 |

## Appendix A: Full vision (post-MVP)

| World | Possible name | Grades | Phase |
|---|---|---|---|
| Math | Numeria | 1–6 | 3.3 (1–2), 6.3a (3–4), 6.5a (5–6) |
| English & Reading | Letterwood | 1–6 | 4.1 (1–2), 6.3a (3–4), 6.5a (5–6) |
| Science | Sproutspire | 1–6 | 6.1 (1–2), 6.3b (3–4), 6.5b (5–6) |
| Geography & History | Atlas Isles | 1–6 | 6.2 (1–2), 6.3b (3–4), 6.5b (5–6) |
| Life Skills | Hearthvale | 1–6 | 6.4 (1–2), 6.4b (3–4), 6.5c (5–6) |

Other post-MVP ideas: recorded character voices, more activity types (block coding, word problems), seasonal events without time pressure, more languages.
