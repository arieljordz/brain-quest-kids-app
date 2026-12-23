/**
 * A `#RRGGBB` color made lighter (amount 0 to 1, toward white) or darker (0 to -1, toward black),
 * for the edges and highlights of raised pieces. Pure JS, so it can be tested in Node.
 */
export function shade(hex, amount) {
  const target = amount > 0 ? 255 : 0;
  const mix = Math.min(1, Math.abs(amount));
  const channels = [1, 3, 5].map((i) => {
    const value = parseInt(hex.slice(i, i + 2), 16);
    return Math.round(value + (target - value) * mix)
      .toString(16)
      .padStart(2, '0');
  });
  return `#${channels.join('')}`.toUpperCase();
}
