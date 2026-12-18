/**
 * Content shows clocks and shapes as single symbols (🕒, 🔺, 🟦, ▬). Emoji look different on each
 * phone, so the app draws these itself (Phase 4.5). The content stays as it is: the symbol is the
 * data, this decides how it looks. Pure JS, so it can be tested in Node.
 */

const CLOCK_ON_THE_HOUR = 0x1f550; // 🕐 one o'clock … 🕛 twelve o'clock
const CLOCK_HALF_PAST = 0x1f55c; // 🕜 half past one … 🕧 half past twelve

const SHAPES = {
  '🔴': { shape: 'circle', fill: '#EF4444' },
  '🟠': { shape: 'circle', fill: '#F59E0B' },
  '🟡': { shape: 'circle', fill: '#FACC15' },
  '🟢': { shape: 'circle', fill: '#22C55E' },
  '🔵': { shape: 'circle', fill: '#3B82F6' },
  '🟣': { shape: 'circle', fill: '#8B5CF6' },
  '🟥': { shape: 'square', fill: '#EF4444' },
  '🟧': { shape: 'square', fill: '#F59E0B' },
  '🟨': { shape: 'square', fill: '#FACC15' },
  '🟩': { shape: 'square', fill: '#22C55E' },
  '🟦': { shape: 'square', fill: '#3B82F6' },
  '🟪': { shape: 'square', fill: '#8B5CF6' },
  '🔺': { shape: 'triangle', fill: '#EF4444' },
  '▬': { shape: 'rectangle', fill: '#8B5CF6' },
};

/**
 * What to draw for a tile's text: `{ type: 'clock', hour, minute }`, `{ type: 'shape', shape,
 * fill }`, or null to show the text as it is. Only a lone symbol is drawn.
 */
export function symbolArt(text) {
  if (typeof text !== 'string') return null;
  const symbol = text.replace(/\uFE0F/g, '').trim();
  if ([...symbol].length !== 1) return null;
  const code = symbol.codePointAt(0);
  if (code >= CLOCK_ON_THE_HOUR && code < CLOCK_ON_THE_HOUR + 12) {
    return { type: 'clock', hour: code - CLOCK_ON_THE_HOUR + 1, minute: 0 };
  }
  if (code >= CLOCK_HALF_PAST && code < CLOCK_HALF_PAST + 12) {
    return { type: 'clock', hour: code - CLOCK_HALF_PAST + 1, minute: 30 };
  }
  const shape = SHAPES[symbol];
  return shape ? { type: 'shape', ...shape } : null;
}

/** Angles in degrees, clockwise from 12, for the hour and minute hands. */
export function handAngles(hour, minute) {
  return { hour: ((hour % 12) + minute / 60) * 30, minute: minute * 6 };
}
