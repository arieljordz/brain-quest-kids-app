# BrainQuest Kids: Game Design Document

**Version:** 1.0 · **Status:** ✅ Approved (2026-12-17) · **Scope:** MVP, with the full vision in the appendix

Decisions made during review are recorded in [section 14](#14-decisions-log). Update this document and the log whenever a design decision changes.

---

## 1. Vision

BrainQuest Kids is an adventure game where learning *is* the adventure. Children explore magical worlds, help characters and restore lost light by solving short, well-designed learning activities. Parents get a safe, ad-free app and a clear view of what their child is learning.

### Design pillars

1. **Learning is the gameplay.** Every activity teaches or practises a real skill. There are no filler mini-games between lessons.
2. **Always encouraging.** Mistakes lead to hints, never to punishment. There are no lives, timers or "game over" screens.
3. **Short, satisfying sessions.** A lesson takes 5–8 minutes. Something rewarding happens at least every minute.
4. **Trust for parents.** No ads, no in-app purchases, no tracking, no manipulative design.

## 2. Audience

| | MVP | Full vision |
|---|---|---|
| Ages | 6–8 | 6–12 |
| Grades | 1–2 | 1–6 |
| Reading level | Early readers: every prompt has read-aloud | Independent readers from grade 3 |
| Who installs it | A parent | A parent (school use later, maybe) |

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

| | Math World | English World | Science World (Phase 6.1) |
|---|---|---|---|
| Name | **Numeria** | **Letterwood** | **Sproutspire** |
| Setting | Glowing crystal caves and a number forest where trees grow in counted rows | A storybook forest with talking books, letter-shaped trees and rhyming rivers | A giant sprouting tree-tower full of greenhouses, weather vanes and little gadgets |
| Guide | **Professor Hoot**, a clever owl who loves patterns | **Scribble**, a cheerful fox with a quill | **Bramble**, a curious hedgehog scientist with goggles |
| Lessons | 10 (grades 1–2) | 10 (grades 1–2) | 10 (grades 1–2) |
| Quests | 3 | 3 | 3 |

All worlds are open from the start. The child chooses where to go. Sproutspire came after the MVP, in Phase 6.1.

### Lesson topics

**Numeria (Math):** counting to 20 · counting to 100 · comparing numbers · addition within 10 · subtraction within 10 · addition within 20 · subtraction within 20 · shapes · telling time (hours and half hours) · money basics

**Letterwood (English):** letter recognition · letter sounds (as the first sounds of words) · CVC words · sight words 1 · sight words 2 · rhyming words · simple sentences · nouns and verbs · short reading comprehension · spelling simple words

**Sproutspire (Science):** living and non-living things · what plants need · animal homes · animal groups · the five senses · materials · solids, liquids and gases · weather and seasons · pushes and pulls · day, night and the sky

Both topic lists were confirmed on 2026-12-18 (Phases 3.3 and 4.1).

## 5. Core game loop

```mermaid
flowchart LR
    A[Choose profile] --> B[World select]
    B --> C[World map]
    C --> D[Tap a crystal node]
    D --> E[Lesson: 8–12 activities]
    E --> F[Results: stars]
    F --> G[Rewards: XP, coins, level-up]
    G --> H{Quest or achievement done?}
    H -- yes --> I[Celebration + bonus]
    H -- no --> J[Next node unlocks]
    I --> J
    J --> C
    C -. spend coins .-> K[Shop / wardrobe]
    K -.-> C
```

**In words:** pick a crystal on the map → play a short lesson → earn stars, XP and coins → watch the crystal light up and the next one unlock → occasionally finish a quest or badge → spend coins on the character → pick the next crystal.

### Reward rhythm

| How often | What the child gets |
|---|---|
| Every activity (~30–40 s) | Instant feedback: sparkle and sound on correct, gentle encouragement on wrong |
| Every lesson (~5–8 min) | Stars, XP bar filling, coins counting up, crystal relit, next node unlocked |
| Every 1–2 lessons | A level-up (early on) |
| Every 3–4 lessons | A quest step or achievement |
| Whenever they choose | Buy and wear a new item |

### Session shape

A typical session is **2–3 lessons (10–20 minutes)**. After about 20 minutes of play, Pip suggests a break at the next lesson end ("Great questing! Time to rest your eyes?"). The child can carry on; it's a nudge, not a lock. Parent-set time limits come post-MVP (Phase 6.5).

## 6. Lessons and activities

### Lesson structure

1. **Intro** (10–15 s): the guide states the goal in one sentence, read aloud.
2. **Activities**: 8–12, mixed types, gently increasing in difficulty within the lesson.
3. **Results**: stars and a short message from the guide.
4. **Rewards**: XP, coins, level-up if any.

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

- **Within a world:** the next node unlocks when the previous one has at least 1 star (i.e. it's been completed).
- **Between worlds:** both MVP worlds are open from the start.
- **Shop items:** some items need a minimum level (see section 9).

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

The curve continues the same way, with no level cap. Each level-up has a celebration and, at levels 3, 5, 8 and 10, unlocks new shop items.

## 8. Reward economy

### Rewards table

| Action | XP | Coins |
|---|---|---|
| Activity correct on 1st try | 10 | 1 |
| Activity correct on 2nd or 3rd try | 5 | 0 |
| Activity answer revealed | 2 | 0 |
| Lesson completed (first time) | 20 | 10 |
| Lesson replayed | 10 | 2 |
| Each **new** star earned on a lesson | — | 5 |
| Quest completed | 50 | 30 |
| Achievement unlocked | — | 25 |

"New" stars means stars above the lesson's previous best. Getting 3 stars, then replaying for 3 stars again, gives no star coins the second time. This rewards improving without encouraging endless replay grinding.

### Example: a perfect first run of a 10-activity lesson

- 10 activities × 10 XP = 100 XP, 10 coins
- Lesson completed = 20 XP, 10 coins
- 3 new stars = 15 coins
- **Total: 120 XP, 35 coins**

### What the MVP gives in total (one child, both worlds)

| Source | XP | Coins |
|---|---|---|
| 20 lessons, average run (8 of 10 first try, 2 stars: 110 XP, 28 coins each) | 2,200 | 560 |
| 20 lessons, perfect (120 XP, 35 coins each) | 2,400 | 700 |
| 6 quests | 300 | 180 |
| 13 achievements | — | 325 |
| **Total, average play with no replays** | **2,500 (level 9)** | **1,065** |
| **Total, perfect play with no replays** | **2,700 (level 10)** | **1,205** |

So completing all MVP content puts a child at about **level 9–10**, with level-ups after nearly every lesson at the start and every 2–3 lessons near the end.

### Coin sinks

Coins are only spent on cosmetic items (section 9). The MVP shop's 20 items cost about **1,470 coins in total**, a bit more than even a perfect run gives, so a child who wants everything replays some lessons to raise their stars. That's the replay we want.

## 9. Character, shop and inventory

- **Starter avatars:** 8 to choose from at profile creation, in a mix of looks so every child can find one that feels like them: **4 human kids** (varied skin tones, hair and styles) and **4 animal characters**.
- **Slots:** hat, outfit, accessory, pet companion.
- **MVP catalog:** about 20 items.

| Price band | Count | Examples | Level needed |
|---|---|---|---|
| 30–50 coins | 8 | Basic caps, colored coats, star badge | 1 |
| 60–90 coins | 7 | Wizard hat, explorer outfit, crystal wand | 3–5 |
| 100–150 coins | 5 | Pets (baby dragon, owl chick, glow fox), royal crown | 8–10 |

- Items are **cosmetic only**: they never affect learning or difficulty.
- Items are **only ever bought with earned coins.** No real money, no random boxes.
- The character appears on the map, the HUD and the profile chooser.
- **The full catalog** (names, prices, levels) is in `content/global/items.json` and listed in [Phase 4.2](phases/4.2-character-inventory.md). Until the drawn layers in 4.5, items show as emoji around the avatar: the hat on top, the outfit colors the ring, the accessory as a corner badge, the pet beside.
- Quest prizes (e.g. Hoot's Spectacles) are worn like shop items but can't be bought.

## 10. Quests

A quest is a small goal across several lessons, given by a world's guide with a line of story.

| Quest type | Rule |
|---|---|
| `complete_lessons` | Finish N specific lessons |
| `earn_stars` | Earn N stars in a world |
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

Each quest gives 50 XP and 30 coins, and the final quest of each world also gives a unique item (Hoot's Spectacles, Scribble's Quill, Bramble's Magnifying Glass).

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
| 14 | Sproutspire Hero | Complete all Sproutspire lessons (Phase 6.1) |
| 13 | First Treasure | Buy your first item |

Locked badges show as silhouettes with a hint about how to earn them, and a progress bar where there is a count ("12 / 25"). Each badge gives 25 coins once. A new badge pops up full screen with confetti (after quests, before a level-up). Until the drawn art in 4.5, each badge is an emoji on a gold medal. Badges are checked against everything done so far, so one earned before badges existed unlocks on the next lesson. "Played on N days" achievements count days played, **not consecutive streaks**, so missing a day never takes anything away.

## 12. Look and feel

### Art direction

- Bright, warm 2D art with rounded shapes and soft shading. Friendly, not babyish, so 8-year-olds don't feel it's "for little kids".
- Each world has its own color palette: Numeria in teal and purple crystal tones, Letterwood in forest greens and warm paper colors.
- Large, clear UI with rounded buttons, icons paired with words, and minimal text on screen.
- **Asset source:** a mix. Licensed asset packs form the base (UI, icons, backgrounds), with AI-generated art filling gaps, all kept in one consistent style. An illustrator may refine the key characters later.
- **MVP art (Phase 4.5):** the icon, splash, Pip, Professor Hoot, Scribble, clock faces and shapes are simple vector drawings made in code. Avatars, items, badges and map scenery are emoji until an art pack arrives.

### Audio direction

- Short, satisfying sound effects for taps, correct answers, coins, unlocks and level-ups.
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
- No time pressure anywhere.
- Supports the system text size within the layout's limits.

## 13. Child-safety and ethical design rules

These are rules for every phase, not features.

- No ads, no in-app purchases, no third-party analytics or tracking.
- No loot boxes or random rewards bought with anything.
- No "your streak will be lost!" pressure, no countdown offers, no guilt messages.
- No social features, chat or public profiles with children's data.
- Children enter only a first name or nickname. Everything else is entered by the parent.
- Anything that leaves the child area (settings, links, account) sits behind a parental gate.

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

## Appendix A: Full vision (post-MVP)

| World | Possible name | Grades | Phase |
|---|---|---|---|
| Math | Numeria | 1–6 | 3.3 (1–2), 6.3, 6.8 |
| English & Reading | Letterwood | 1–6 | 4.1 (1–2), 6.3, 6.8 |
| Science | Sproutspire | 1–6 | 6.1 (1–2), 6.3, 6.8 |
| Geography & History | *e.g. Atlas Isles* | 1–6 | 6.2 |
| Coding | *e.g. Gearworks* | 1–6 | 6.6 |
| Life Skills | *e.g. Hearthvale* | 1–6 | 6.7 |

Other post-MVP ideas: parent-set time limits, weekly parent summaries, recorded character voices, more activity types (block coding, word problems), seasonal events without time pressure, more languages.
