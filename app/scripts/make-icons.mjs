// Builds the app icon, Android adaptive icon layers, splash image and favicon from SVG (Phase 4.5).
// Pip, the glowing lantern sprite, on BrainQuest purple and teal. Same drawing as
// src/art/Characters.js (Pip), kept here as SVG text.
//
//   npm run icons        (from app/) → assets/*.png
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';

const APP = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const INK = '#2D2A4A';

/** Pip in a 100×100 box. `mono` draws a plain white silhouette (Android themed icons). */
function pip({ mono = false, glow = true } = {}) {
  if (mono) {
    return `
      <path d="M50 6 C57 16 61 22 57 30 C55 34 45 34 43 30 C39 22 43 16 50 6 Z" fill="#fff"/>
      <rect x="36" y="28" width="28" height="8" rx="3" fill="#fff"/>
      <rect x="28" y="34" width="44" height="46" rx="18" fill="#fff"/>
      <rect x="38" y="78" width="24" height="6" rx="3" fill="#fff"/>`;
  }
  return `
    ${glow ? '<circle cx="50" cy="56" r="46" fill="url(#glow)"/>' : ''}
    <path d="M50 6 C57 16 61 22 57 30 C55 34 45 34 43 30 C39 22 43 16 50 6 Z" fill="#F59E0B"/>
    <path d="M50 16 C53 22 54 25 52 29 C51 31 49 31 48 29 C46 25 47 22 50 16 Z" fill="#FFF3C4"/>
    <rect x="36" y="28" width="28" height="8" rx="3" fill="#5B32B0"/>
    <rect x="28" y="34" width="44" height="46" rx="18" fill="#FFD166" stroke="#E0A000" stroke-width="2"/>
    <circle cx="42" cy="54" r="4.5" fill="${INK}"/>
    <circle cx="58" cy="54" r="4.5" fill="${INK}"/>
    <circle cx="43.5" cy="52.5" r="1.5" fill="#fff"/>
    <circle cx="59.5" cy="52.5" r="1.5" fill="#fff"/>
    <ellipse cx="35" cy="63" rx="4" ry="3" fill="#FF8FAB" opacity="0.7"/>
    <ellipse cx="65" cy="63" rx="4" ry="3" fill="#FF8FAB" opacity="0.7"/>
    <path d="M44 64 Q50 70 56 64" stroke="${INK}" stroke-width="2.5" stroke-linecap="round" fill="none"/>
    <rect x="38" y="78" width="24" height="6" rx="3" fill="#5B32B0"/>`;
}

const defs = `
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#7B4FD6"/>
      <stop offset="1" stop-color="#2BB3A3"/>
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="55%" r="50%">
      <stop offset="0" stop-color="#FFE58A" stop-opacity="0.95"/>
      <stop offset="1" stop-color="#FFE58A" stop-opacity="0"/>
    </radialGradient>
  </defs>`;

/** Little four-point sparkles scattered on the background (positions in a 100×100 box). */
const sparkles = [
  [16, 20, 3],
  [84, 16, 2.4],
  [12, 70, 2],
  [88, 78, 3],
  [74, 46, 1.6],
]
  .map(
    ([x, y, s]) =>
      `<path d="M${x} ${y - s * 2} L${x + s * 0.6} ${y - s * 0.6} L${x + s * 2} ${y} L${x + s * 0.6} ${y + s * 0.6} L${x} ${y + s * 2} L${x - s * 0.6} ${y + s * 0.6} L${x - s * 2} ${y} L${x - s * 0.6} ${y - s * 0.6} Z" fill="#FFF3C4" opacity="0.85"/>`,
  )
  .join('');

/** An SVG of `size` px: optional background, then Pip scaled to `scale` of the size, centred. */
function svg({ size = 1024, background = true, stars = background, scale = 0.72, ...pipOptions }) {
  const offset = (100 - 100 * scale) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">
    ${defs}
    ${background ? '<rect width="100" height="100" fill="url(#sky)"/>' : ''}
    ${stars ? sparkles : ''}
    <g transform="translate(${offset} ${offset + 2 * scale}) scale(${scale})">${pip(pipOptions)}</g>
  </svg>`;
}

function png(file, svgText, size) {
  const out = new Resvg(svgText, { fitTo: { mode: 'width', value: size } }).render().asPng();
  fs.writeFileSync(path.join(APP, 'assets', file), out);
  console.log(`assets/${file}  ${size}×${size}, ${Math.round(out.length / 1024)} KB`);
}

// iOS and the store: full square, no transparency.
png('icon.png', svg({ scale: 0.74 }), 1024);
// Android adaptive icon: the launcher crops the layers to a circle or squircle, keeping the middle
// two thirds, so Pip stays well inside it.
png(
  'android-icon-background.png',
  svg({ scale: 0, background: true, stars: true }).replace(/<g transform[^]*?<\/g>/, ''),
  1024,
);
png('android-icon-foreground.png', svg({ background: false, stars: false, scale: 0.5 }), 1024);
png(
  'android-icon-monochrome.png',
  svg({ background: false, stars: false, scale: 0.5, mono: true }),
  1024,
);
// Splash: Pip glowing on the purple background colour set in app.json.
png('splash-icon.png', svg({ background: false, stars: false, scale: 0.9 }), 1024);
png('favicon.png', svg({ scale: 0.8 }), 48);
