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

| | Math World | English World | Science World (Phase 6.1) | Geography & History World (Phase 6.2) |
|---|---|---|---|---|
| Name | **Numeria** | **Letterwood** | **Sproutspire** | **Atlas Isles** |
| Setting | Glowing crystal caves and a number forest where trees grow in counted rows | A storybook forest with talking books, letter-shaped trees and rhyming rivers | A giant sprouting tree-tower full of greenhouses, weather vanes and little gadgets | A ring of little islands, each a different land, joined by rope bridges and boats |
| Guide | **Professor Hoot**, a clever owl who loves patterns | **Scribble**, a cheerful fox with a quill | **Bramble**, a curious hedgehog scientist with goggles | **Pebble**, an old sea turtle explorer with a map and a spyglass, who has seen the whole world and remembers long ago |
| Lessons | 10 (grades 1–2) | 10 (grades 1–2) | 10 (grades 1–2) | 10 (grades 1–2) |
| Quests | 3 | 3 | 3 | 3 |

All worlds are open from the start. The child chooses where to go. Sproutspire came after the MVP, in Phase 6.1, and Atlas Isles in Phase 6.2.

### Who plays

One player per phone. The app opens straight on **Choose a world**: there is no welcome screen, sign-up, log-in or "Who's playing?". A new player is called **Quester** with a starter avatar; both can be changed in Settings. Progress is saved on the phone (section 13).

### Lesson topics

**Numeria (Math):** counting to 20 · counting to 100 · comparing numbers · addition within 10 · subtraction within 10 · addition within 20 · subtraction within 20 · shapes · telling time (hours and half hours) · money basics

**Letterwood (English):** letter recognition · letter sounds (as the first sounds of words) · CVC words · sight words 1 · sight words 2 · rhyming words · simple sentences · nouns and verbs · short reading comprehension · spelling simple words

**Sproutspire (Science):** living and non-living things · what plants need · animal homes · animal groups · the five senses · materials · solids, liquids and gases · weather and seasons · pushes and pulls · day, night and the sky

**Atlas Isles (Geography & History):** reading maps · directions · land and water · continents and oceans · where people live · community helpers · famous places · then and now · long ago and today (days, past and future) · around the world (greetings, foods, clothes)

Atlas Isles uses a worldwide mix of examples: landmarks from every continent, and no country-specific holidays, money, emergency numbers, politics, wars or religion (confirmed 2026-12-19).

Both topic lists were confirmed on 2026-12-18 (Phases 3.3 and 4.1).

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

- **Within a world:** the next node unlocks when the previous one has at least 1 star (i.e. it's been completed).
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

### What the four worlds give in total

| Source | XP |
|---|---|
| 40 lessons, average run (8 of 10 first try, 2 stars: 110 XP each) | 4,400 |
| 40 lessons, perfect (120 XP each) | 4,800 |
| 12 quests | 600 |
| **Total, average play with no replays** | **5,000 (level 13)** |
| **Total, perfect play with no replays** | **5,400 (level 14)** |

So finishing all four worlds puts a player at about **level 13–14**, with level-ups after nearly every lesson at the start and every 2–3 lessons near the end. Replaying a lesson gives the replay XP and can raise its stars.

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

Each quest gives 50 XP.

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

Locked badges show as silhouettes with a hint about how to earn them, and a progress bar where there is a count ("12 / 25"). A new badge pops up full screen with confetti (after quests, before a level-up). Until the drawn art in 4.5, each badge is an emoji on a gold medal. Badges are checked against everything done so far, so a badge added in a new version unlocks on the next lesson. "Played on N days" achievements count days played, **not consecutive streaks**, so missing a day never takes anything away.

## 12. Look and feel

### Art direction

- Bright, warm 2D art with rounded shapes and soft shading. Friendly, not babyish, so 8-year-olds don't feel it's "for little kids".
- Each world has its own color palette: Numeria in teal and purple crystal tones, Letterwood in forest greens and warm paper colors.
- Large, clear UI with rounded buttons, icons paired with words, and minimal text on screen.
- **Asset source:** a mix. Licensed asset packs form the base (UI, icons, backgrounds), with AI-generated art filling gaps, all kept in one consistent style. An illustrator may refine the key characters later.
- **MVP art (Phase 4.5):** the icon, splash, Pip, Professor Hoot, Scribble, clock faces and shapes are simple vector drawings made in code. Avatars, badges and map scenery are emoji until an art pack arrives.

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

## Appendix A: Full vision (post-MVP)

| World | Possible name | Grades | Phase |
|---|---|---|---|
| Math | Numeria | 1–6 | 3.3 (1–2), 6.3, 6.8 |
| English & Reading | Letterwood | 1–6 | 4.1 (1–2), 6.3, 6.8 |
| Science | Sproutspire | 1–6 | 6.1 (1–2), 6.3, 6.8 |
| Geography & History | Atlas Isles | 1–6 | 6.2 (1–2) |
| Coding | *e.g. Gearworks* | 1–6 | 6.6 |
| Life Skills | *e.g. Hearthvale* | 1–6 | 6.7 |

Other post-MVP ideas: recorded character voices, more activity types (block coding, word problems), seasonal events without time pressure, more languages.
