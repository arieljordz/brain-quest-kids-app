const MAX_STEPS = 6;

/**
 * The numbers the star counter shows on its way from `from` to `to`, ending on `to`. One star at a
 * time for a lesson's worth; bigger jumps take bigger steps, so counting never drags. Empty when
 * there is nothing to count up.
 */
export function countUpSteps(from, to) {
  if (from == null || to <= from) return [];
  const gain = to - from;
  const count = Math.min(gain, MAX_STEPS);
  return Array.from({ length: count }, (_, i) => from + Math.round((gain * (i + 1)) / count));
}
