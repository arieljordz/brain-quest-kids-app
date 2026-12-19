// Pure rules for the player's name: no React Native imports, so they run in plain Node tests.

export const DEFAULT_NAME = 'Quester';
export const NAME_MAX = 20;

/** A display name: single spaces, trimmed, at most NAME_MAX characters; "Quester" if empty. */
export function cleanName(name) {
  const clean = String(name ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, NAME_MAX)
    .trim();
  return clean || DEFAULT_NAME;
}
