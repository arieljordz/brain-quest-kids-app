/**
 * The 8 starter avatars (GDD §9, content/global/avatars.json): 4 kids and 4 animals.
 * Shown as emoji on a colored circle until the real artwork arrives (Phase 4.5).
 * IDs must match content/global/avatars.json, which the API checks against.
 */
export const AVATARS = [
  { id: 'avatar.kid-1', label: 'Explorer with curly hair', emoji: '👧🏾', bg: '#FFE3C7' },
  { id: 'avatar.kid-2', label: 'Explorer with short hair', emoji: '👦🏻', bg: '#D9F2FF' },
  { id: 'avatar.kid-3', label: 'Explorer with a big smile', emoji: '🧒🏽', bg: '#E6F7D9' },
  { id: 'avatar.kid-4', label: 'Explorer with pigtails', emoji: '👧🏼', bg: '#F5E1FF' },
  { id: 'avatar.fox', label: 'Fox', emoji: '🦊', bg: '#FFE8D6' },
  { id: 'avatar.bear', label: 'Bear', emoji: '🐻', bg: '#F1E4D8' },
  { id: 'avatar.cat', label: 'Cat', emoji: '🐱', bg: '#FFF4C7' },
  { id: 'avatar.panda', label: 'Panda', emoji: '🐼', bg: '#E8ECF2' },
];

const BY_ID = new Map(AVATARS.map((a) => [a.id, a]));
const FALLBACK = { id: 'unknown', label: 'Player', emoji: '🙂', bg: '#FFF1C7' };

export const getAvatar = (id) => BY_ID.get(id) ?? FALLBACK;
