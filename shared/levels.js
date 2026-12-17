'use strict';

/**
 * Level curve (GDD §7): going from level L to L + 1 takes 100 + 50 × (L − 1) XP.
 * Level 1 starts at 0 XP. There is no level cap.
 */
const FIRST_LEVEL = 1;

/** XP needed to go from `level` to the next level. */
function xpForNextLevel(level) {
  return 100 + 50 * (Math.max(FIRST_LEVEL, level) - 1);
}

/** Total XP needed to reach `level` from 0 XP (level 1 → 0, level 2 → 100, level 3 → 250). */
function totalXpForLevel(level) {
  const steps = Math.max(FIRST_LEVEL, Math.floor(level)) - 1;
  // Sum of 100 + 50k for k = 0 … steps − 1.
  return 100 * steps + (50 * steps * (steps - 1)) / 2;
}

/** The level a child with `xp` total XP is on. */
function levelForXp(xp) {
  let level = FIRST_LEVEL;
  const total = Math.max(0, Number(xp) || 0);
  while (totalXpForLevel(level + 1) <= total) level += 1;
  return level;
}

/** Where `xp` sits inside its level, for the XP bar. */
function levelProgress(xp) {
  const total = Math.max(0, Number(xp) || 0);
  const level = levelForXp(total);
  const into = total - totalXpForLevel(level);
  const needed = xpForNextLevel(level);
  return { level, xpIntoLevel: into, xpForNextLevel: needed, fraction: into / needed };
}

module.exports = { FIRST_LEVEL, xpForNextLevel, totalXpForLevel, levelForXp, levelProgress };
