import { levelProgress } from '../../../shared/levels.js';
import { newlyCompletedQuests, questXp } from '../../../shared/quests.js';
import { lessonRewards, levelChange } from '../../../shared/rewards.js';
import { achievementFacts, newlyUnlocked, retrySuccessesIn } from '../../../shared/achievements.js';

export { levelProgress };

/** A player who hasn't finished a lesson yet. */
export const EMPTY_PROGRESS = {
  xp: 0,
  lessons: {}, // lessonId → { bestStars, completions }
  celebratedLevel: 1, // the highest level whose level-up celebration has been shown
  quests: {}, // questId → { completedAt }: the quest is done and its XP was given
  questsGiven: {}, // questId → true: the guide has told the player about this quest
  achievements: {}, // achievementId → { unlockedAt }: the badge is unlocked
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

/** Lesson id → best stars, from the player's progress. */
export function bestStarsOf(progress) {
  return Object.fromEntries(
    Object.entries(progress?.lessons ?? {}).map(([id, l]) => [id, l.bestStars ?? 0]),
  );
}

/**
 * Adds a finished lesson run to the player's progress. Returns the new progress and the outcome
 * the rewards screen shows (stars, XP with a breakdown, XP before, quests completed, badges won and
 * any level-up).
 *
 * `world` is the lesson's world, `{ lessonIds, quests }`, for quest progress. A quest's XP is
 * given in the same update that first finds it done, and the quest is then marked completed, so
 * it is given exactly once.
 *
 * `game` is for badges: `{ achievements, worlds }` (all the badges, and every world as
 * `{ id, lessonIds }`). Badges are checked against everything so far, and each is unlocked once.
 */
export function applyLessonRun(progress, lessonId, attempts, world, now = Date.now(), game = {}) {
  const before = { ...EMPTY_PROGRESS, ...progress };
  const previous = before.lessons[lessonId];
  const rewards = lessonRewards(attempts, previous);
  const next = {
    ...before,
    xp: before.xp + rewards.xp,
    lessons: {
      ...before.lessons,
      [lessonId]: { bestStars: rewards.bestStars, completions: (previous?.completions ?? 0) + 1 },
    },
  };

  const done = world
    ? newlyCompletedQuests(world.quests, world.lessonIds, bestStarsOf(next), next.quests)
    : [];
  const bonus = questXp(done);
  if (done.length) {
    next.xp += bonus;
    next.quests = {
      ...next.quests,
      ...Object.fromEntries(done.map((q) => [q.id, { completedAt: now }])),
    };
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
    retrySuccesses: next.retrySuccesses,
  });
  const badges = newlyUnlocked(game.achievements ?? [], facts, next.achievements);
  if (badges.length) {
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
      quests: done.map(({ id, title, completeText, rewards: r }) => ({
        id,
        title,
        completeText,
        rewards: r,
      })),
      questXp: bonus,
      achievements: badges.map(({ id, name, description, emoji }) => ({
        id,
        name,
        description,
        emoji,
      })),
      totalXp: rewards.xp + bonus,
      levelUp: levelChange(before.xp, rewards.xp + bonus),
    },
  };
}

/** What the HUD shows. */
export function statsOf(progress) {
  const p = { ...EMPTY_PROGRESS, ...progress };
  const totalStars = Object.values(p.lessons).reduce((sum, l) => sum + (l.bestStars ?? 0), 0);
  return { ...levelProgress(p.xp), xp: p.xp, totalStars };
}

/** True if this run reached a level whose celebration hasn't been shown yet. */
export function shouldCelebrate(outcome, celebratedLevel = 1) {
  return Boolean(outcome?.levelUp) && outcome.levelUp.to > celebratedLevel;
}
