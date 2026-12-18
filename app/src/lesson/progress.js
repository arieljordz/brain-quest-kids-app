import { levelProgress } from '../../../shared/levels.js';
import { newlyCompletedQuests, questRewards } from '../../../shared/quests.js';
import { lessonRewards, levelChange } from '../../../shared/rewards.js';
import {
  achievementFacts,
  achievementRewards,
  newlyUnlocked,
  retrySuccessesIn,
} from '../../../shared/achievements.js';

export { levelProgress };

/** A child who hasn't finished a lesson yet. */
export const EMPTY_PROGRESS = {
  xp: 0,
  coins: 0,
  lessons: {}, // lessonId → { bestStars, completions }
  celebratedLevel: 1, // the highest level whose level-up celebration has been shown
  quests: {}, // questId → { completedAt }: the quest is done and its reward was given
  questsGiven: {}, // questId → true: the guide has told the child about this quest
  items: [], // item ids owned: bought in the shop or won from quests
  equipped: { hat: null, outfit: null, accessory: null, pet: null }, // item id worn in each slot
  achievements: {}, // achievementId → { unlockedAt }: the badge is unlocked and its reward given
  daysPlayed: 0, // different days with a finished lesson
  lastDayPlayed: null, // the latest of them, "YYYY-MM-DD" in the phone's time zone
  retrySuccesses: 0, // answers right on the third try (Never Give Up)
};

/** "YYYY-MM-DD" in the phone's own time zone, for the days-played count. */
export function localDateOf(date) {
  const d = new Date(date);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Lesson id → best stars, from a child's progress. */
export function bestStarsOf(progress) {
  return Object.fromEntries(
    Object.entries(progress?.lessons ?? {}).map(([id, l]) => [id, l.bestStars ?? 0]),
  );
}

/**
 * Adds a finished lesson run to a child's progress. Returns the new progress and the outcome the
 * rewards screen shows (stars, XP, coins with a breakdown, totals before, quests completed and
 * any level-up).
 *
 * `world` is the lesson's world, `{ lessonIds, quests }`, for quest progress. A quest's reward is
 * given in the same update that first finds it done, and the quest is then marked completed, so
 * it is given exactly once.
 *
 * `game` is for badges: `{ achievements, worlds, isShopItem }` (all the badges, every world as
 * `{ id, lessonIds }`, and which owned items were bought). Badges are checked against everything
 * so far, the same way as on the server, and each is unlocked (with its reward) once.
 */
export function applyLessonRun(progress, lessonId, attempts, world, now = Date.now(), game = {}) {
  const before = { ...EMPTY_PROGRESS, ...progress };
  const previous = before.lessons[lessonId];
  const rewards = lessonRewards(attempts, previous);
  const next = {
    ...before,
    xp: before.xp + rewards.xp,
    coins: before.coins + rewards.coins,
    lessons: {
      ...before.lessons,
      [lessonId]: { bestStars: rewards.bestStars, completions: (previous?.completions ?? 0) + 1 },
    },
  };

  const done = world
    ? newlyCompletedQuests(world.quests, world.lessonIds, bestStarsOf(next), next.quests)
    : [];
  const bonus = questRewards(done);
  if (done.length) {
    next.xp += bonus.xp;
    next.coins += bonus.coins;
    next.quests = {
      ...next.quests,
      ...Object.fromEntries(done.map((q) => [q.id, { completedAt: now }])),
    };
    next.items = [...new Set([...next.items, ...bonus.itemIds])];
  }

  // Days played and third-try answers, then badges.
  const today = localDateOf(now);
  if (!before.lastDayPlayed || today > before.lastDayPlayed) {
    next.daysPlayed = before.daysPlayed + 1;
    next.lastDayPlayed = today;
  }
  next.retrySuccesses = before.retrySuccesses + retrySuccessesIn(attempts);
  const facts = achievementFacts({
    bestStars: bestStarsOf(next),
    worlds: game.worlds ?? [],
    level: levelProgress(next.xp).level,
    daysPlayed: next.daysPlayed,
    itemsPurchased: next.items.filter((id) => game.isShopItem?.(id)).length,
    retrySuccesses: next.retrySuccesses,
  });
  const badges = newlyUnlocked(game.achievements ?? [], facts, next.achievements);
  const badgeBonus = achievementRewards(badges);
  if (badges.length) {
    next.xp += badgeBonus.xp;
    next.coins += badgeBonus.coins;
    next.achievements = {
      ...next.achievements,
      ...Object.fromEntries(badges.map((a) => [a.id, { unlockedAt: now }])),
    };
  }

  return {
    progress: next,
    outcome: {
      ...rewards,
      lessonId,
      xpBefore: before.xp,
      coinsBefore: before.coins,
      quests: done.map(({ id, title, completeText, rewards: r }) => ({
        id,
        title,
        completeText,
        rewards: r,
      })),
      questXp: bonus.xp,
      questCoins: bonus.coins,
      achievements: badges.map(({ id, name, description, emoji, rewards: r }) => ({
        id,
        name,
        description,
        emoji,
        rewards: r,
      })),
      totalXp: rewards.xp + bonus.xp + badgeBonus.xp,
      totalCoins: rewards.coins + bonus.coins + badgeBonus.coins,
      levelUp: levelChange(before.xp, rewards.xp + bonus.xp + badgeBonus.xp),
    },
  };
}

/** What the HUD shows. */
export function statsOf(progress) {
  const p = { ...EMPTY_PROGRESS, ...progress };
  const totalStars = Object.values(p.lessons).reduce((sum, l) => sum + (l.bestStars ?? 0), 0);
  return { ...levelProgress(p.xp), xp: p.xp, coins: p.coins, totalStars };
}

/** True if this run reached a level whose celebration hasn't been shown yet. */
export function shouldCelebrate(outcome, celebratedLevel = 1) {
  return Boolean(outcome?.levelUp) && outcome.levelUp.to > celebratedLevel;
}
