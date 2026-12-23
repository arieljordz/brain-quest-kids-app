// Design tokens for BrainQuest Kids. See docs/GDD.md §12 (look and feel).
// Use these instead of hard-coded values so the look can be tuned in one place.

export const colors = {
  background: '#FFF9F0', // warm paper
  surface: '#FFFFFF',
  primary: '#6C4CE0', // Lumina violet: main buttons, links
  primaryDark: '#4B32B5',
  primarySoft: '#ECE6FF',
  accent: '#FFB703', // crystal gold: coins, stars, highlights
  accentSoft: '#FFF1C7',
  success: '#2BB673', // fills and borders; text uses successText
  successText: '#1E7F50', // 5:1 on white
  error: '#E5484D', // always paired with an icon or text, never color alone
  text: '#23203A',
  textMuted: '#6B6880',
  textOnPrimary: '#FFFFFF',
  border: '#ECE6DA',
  overlay: 'rgba(35, 32, 58, 0.5)',
  hudTop: '#7A5CEB', // the 3D HUD (Phase 6.8): lit from above, white text passes 4.5:1 on all of it
  hudBottom: '#5F40D0',
  hudEdge: '#3A2592', // its thick bottom edge, and the wells sunk into it
  gold: '#FFB703', // raised gold pieces, same as accent
  goldLight: '#FFD45C',
  goldEdge: '#B57C00',
};

// Per-world colors; must match theme.primaryColor/secondaryColor in content/packs/<world>/world.json.
export const worldColors = {
  numeria: { primary: '#2BB3A3', secondary: '#7B4FD6', ink: '#13796E' },
  letterwood: { primary: '#3F9B4A', secondary: '#E8B04B', ink: '#2B7A37' },
  sproutspire: { primary: '#3A8DDE', secondary: '#8BC34A', ink: '#2563A8' },
  'atlas-isles': { primary: '#E2793F', secondary: '#2BA6B8', ink: '#A84A17' },
  hearthvale: { primary: '#D9577F', secondary: '#F2B544', ink: '#A3305A' },
};

// Stand-in world art until the illustrated maps come in Phase 4.5: the world card's emoji and
// the scenery scattered over its map.
export const worldArt = {
  numeria: { emoji: '🔢', decor: ['🌲', '💠', '🍄', '✨', '🌿', '🌲'] },
  letterwood: { emoji: '📚', decor: ['🌳', '📖', '🌼', '🍃', '🦋', '🌳'] },
  sproutspire: { emoji: '🔬', decor: ['🌱', '🌻', '🐞', '☁️', '🍄', '🌿'] },
  'atlas-isles': { emoji: '🧭', decor: ['🏝️', '⛵', '🐚', '🌴', '🐠', '🗺️'] },
  hearthvale: { emoji: '🏡', decor: ['🌷', '🍎', '🐝', '🌳', '🌼', '🏡'] },
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
};

export const radius = {
  sm: 12,
  md: 20,
  lg: 28,
  pill: 999,
};

// Minimum touch target sizes (SRS §10): 48 dp everywhere, 64 dp in the child area.
export const touch = {
  min: 48,
  child: 64,
};

// System font for now; a rounded display font is chosen in Phase 4.5 (polish).
export const typography = {
  display: { fontSize: 34, lineHeight: 40, fontWeight: '800' },
  title: { fontSize: 26, lineHeight: 32, fontWeight: '800' },
  heading: { fontSize: 20, lineHeight: 26, fontWeight: '700' },
  body: { fontSize: 17, lineHeight: 24, fontWeight: '400' },
  bodyStrong: { fontSize: 17, lineHeight: 24, fontWeight: '700' },
  caption: { fontSize: 14, lineHeight: 20, fontWeight: '500' },
  button: { fontSize: 19, lineHeight: 24, fontWeight: '800' },
};

export const shadow = {
  card: {
    shadowColor: '#23203A',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
};

export const theme = {
  colors,
  worldColors,
  worldArt,
  spacing,
  radius,
  touch,
  typography,
  shadow,
};
export default theme;
