import Svg, { Circle, Ellipse, G, Path, Rect, Text as SvgText } from 'react-native-svg';
import { roadSegment, rowsOf } from './logic';
import { SKIES, addHills, addSky, collector } from './parts';
import { Cloud, Ridge, SkyLight, Tree } from './shapes';

// Letterwood (GDD §4): a storybook forest with letter trees in ABC order, talking books and a
// rhyming river. The path crosses the river and ends on a giant open book.

const BOOKS = {
  covers: ['#D4573F', '#3F7CAC', '#8E5AA8', '#E0982F'],
  page: '#FFF6E0',
  pageDark: '#E3CDA0',
};
const PALETTES = {
  morning: {
    ...SKIES.morning,
    ...BOOKS,
    peakFar: '#A8D8C0',
    hillFar: '#B4E3A0',
    hillNear: '#4FA45B',
    rimFar: '#DBF5CC',
    rimNear: '#83CB86',
    trunk: '#80563A',
    tree: '#3F9B4A',
    treeDark: '#246B32',
    treeLight: '#8AD183',
    letter: '#FFF9E8',
    water: '#58C1E4',
    waterLight: '#A9E6F7',
    waterDark: '#2E93BC',
  },
  sunset: {
    ...SKIES.sunset,
    ...BOOKS,
    peakFar: '#D9937F',
    hillFar: '#F0C878',
    hillNear: '#8C8A46',
    rimFar: '#FFE6AE',
    rimNear: '#C2B668',
    trunk: '#6B4230',
    tree: '#C9603A',
    treeDark: '#8C3B25',
    treeLight: '#F0A06C',
    letter: '#FFF3D6',
    water: '#E59A7E',
    waterLight: '#FFD3AC',
    waterDark: '#B86A62',
  },
  night: {
    ...SKIES.night,
    ...BOOKS,
    page: '#E6E2F0',
    pageDark: '#A9A3C4',
    hillFar: '#2F6655',
    hillNear: '#173D37',
    rimFar: '#4F9379',
    rimNear: '#2F6B5B',
    trunk: '#3E2F3A',
    tree: '#2A7750',
    treeDark: '#124432',
    treeLight: '#55AE7C',
    letter: '#FFF1B8',
    water: '#2B5C99',
    waterLight: '#5B95CF',
    waterDark: '#1A3D70',
  },
};
const ROAD = {
  open: '#F6E0B0',
  openEdge: '#8F6A3E',
  openPebble: '#DDBB7F',
  locked: '#BAB8BE',
  lockedEdge: '#6D6C78',
  lockedPebble: '#A3A1AA',
};
const SLOT = { width: 34, height: 52 };

function LetterTree({ x, y, letter, scale = 1, colors: c }) {
  return (
    <G>
      <Tree x={x} y={y} scale={scale} colors={c} />
      <SvgText
        x={x}
        y={y - 25 * scale}
        fontSize={17 * scale}
        fontWeight="bold"
        textAnchor="middle"
        fill={c.letter}
      >
        {letter}
      </SvgText>
    </G>
  );
}

/** A talking book, standing up. */
function Book({ x, y, cover, scale = 1, colors: c }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${scale})`}>
      <Ellipse cx={3} cy={1} rx={17} ry={4} fill="#000" opacity={0.14} />
      <Rect x={-9} y={-37} width={24} height={36} rx={2} fill={c.page} />
      <Path d="M11 -36V-3M14 -35V-3" stroke={c.pageDark} strokeWidth={1.2} />
      <Rect x={-14} y={-40} width={24} height={41} rx={4} fill={cover} />
      <Rect x={-14} y={-40} width={5} height={41} rx={2.5} fill="#000" opacity={0.2} />
      <Circle cx={-3} cy={-25} r={3.4} fill="#FFF" />
      <Circle cx={6} cy={-25} r={3.4} fill="#FFF" />
      <Circle cx={-2.4} cy={-24.4} r={1.6} fill="#23203A" />
      <Circle cx={6.6} cy={-24.4} r={1.6} fill="#23203A" />
      <Path
        d="M-3 -16Q1.5 -11 6 -16"
        fill="none"
        stroke="#FFF"
        strokeWidth={2.2}
        strokeLinecap="round"
      />
    </G>
  );
}

/** A huge open book lying on the hill: `size` is half its width. */
function OpenBook({ x, y, size: s, colors: c }) {
  const page = (d) =>
    `M${x} ${y}C${x + d * s * 0.3} ${y - 22} ${x + d * s * 0.75} ${y - 20} ${x + d * s} ${y - 6}V${y + 62}C${x + d * s * 0.75} ${y + 48} ${x + d * s * 0.3} ${y + 46} ${x} ${y + 70}z`;
  const line = (d, n) =>
    `M${x + d * s * 0.16} ${y + 2 + n * 13}Q${x + d * s * 0.5} ${y - 9 + n * 13} ${x + d * s * 0.86} ${y + 5 + n * 13}`;
  return (
    <G>
      <Path
        d={`M${x - s - 9} ${y}L${x - s - 9} ${y + 76}Q${x} ${y + 58} ${x} ${y + 84}Q${x} ${y + 58} ${x + s + 9} ${y + 76}V${y}z`}
        fill={c.covers[0]}
      />
      <Path d={page(-1)} fill={c.page} />
      <Path d={page(1)} fill={c.page} />
      <G stroke={c.pageDark} strokeWidth={3} fill="none" strokeLinecap="round">
        {[0, 1, 2, 3].map((n) => (
          <Path key={n} d={`${line(-1, n)}${line(1, n)}`} />
        ))}
        <Path d={`M${x} ${y}V${y + 70}`} strokeWidth={4} />
      </G>
    </G>
  );
}

function draw({ width: w, height: h, points, colors: c }) {
  const { items, add } = collector();
  const last = points[points.length - 1];
  addSky(add, { width: w, last, bottom: last.top + 150, colors: c });
  addHills(add, { width: w, height: h, from: last.top + 62, colors: c });
  const bookSize = Math.min(150, w * 0.36);
  add(
    'book',
    last.top - 10,
    last.top + 110,
    <OpenBook x={last.left} y={last.top + 14} size={bookSize} colors={c} />,
  );

  // The river, under the stretch of path that crosses the middle of the map.
  const to = points.findIndex((p) => p.top < h * 0.52);
  const [a, b] = [points[to - 1], points[to]];
  const river = (a.top + b.top) / 2;
  const bank = (y, d) =>
    `M-6 ${y}C${w * 0.25} ${y - 22} ${w * 0.6} ${y + 24} ${w + 6} ${y - 6}V${y + d}C${w * 0.6} ${y + d + 30} ${w * 0.25} ${y + d - 16} -6 ${y + d}z`;
  add(
    'river',
    river - 60,
    river + 70,
    <G>
      <Path d={bank(river - 34, 70)} fill={c.waterDark} />
      <Path d={bank(river - 28, 62)} fill={c.water} />
      <G stroke={c.waterLight} strokeWidth={3} strokeLinecap="round" fill="none">
        {[0.06, 0.26, 0.5, 0.72, 0.9].map((f, i) => (
          <Path key={f} d={`M${w * f} ${river - 6 + (i % 3) * 12}q9 -6 18 0t18 0`} />
        ))}
      </G>
    </G>,
  );
  add(
    'bridge',
    b.top,
    a.top,
    <G fill="none">
      <Path d={roadSegment(a, b)} stroke={c.trunk} strokeWidth={50} />
      <Path d={roadSegment(a, b)} stroke={c.pageDark} strokeWidth={42} strokeDasharray="5 5" />
    </G>,
  );

  const spots = [];
  let letters = 0;
  rowsOf(points, w, { from: last.top + 220, to: h - 8, step: 68, size: SLOT, most: 4 })
    .filter(({ y }) => y < river - 34 || y > river + 92)
    .forEach(({ x, y }, i) => {
      const isBook = i % 6 === 2;
      if (isBook) spots.push({ x: x + 14, y: y - 44 });
      add(
        `slot${i}`,
        y - 54,
        y + 8,
        isBook ? (
          <Book x={x} y={y} cover={c.covers[((i / 6) | 0) % c.covers.length]} colors={c} />
        ) : (
          <LetterTree x={x} y={y} letter={String.fromCharCode(65 + (letters++ % 26))} colors={c} />
        ),
      );
    });
  return { items, twinkles: spots };
}

function Card() {
  const c = PALETTES.morning;
  return (
    <Svg width="100%" height="100%" viewBox="0 0 340 200" preserveAspectRatio="xMaxYMax slice">
      <Rect width={340} height={200} fill={c.sky[1]} />
      <Path d="M0 90C100 76 230 104 340 86V200H0z" fill={c.sky[2]} />
      <SkyLight x={304} y={34} r={16} colors={c} />
      <Cloud x={244} y={36} scale={0.7} color={c.cloud} />
      <Path d="M130 140Q220 60 340 96V200H130z" fill={c.peakFar} />
      <Ridge width={340} y={128} wave={16} bottom={200} fill={c.hillFar} rim={c.rimFar} />
      <LetterTree x={252} y={134} letter="A" scale={0.95} colors={c} />
      <LetterTree x={288} y={130} letter="B" scale={0.95} colors={c} />
      <LetterTree x={323} y={136} letter="C" scale={0.95} colors={c} />
      <Ridge width={340} y={160} wave={-14} bottom={200} fill={c.hillNear} rim={c.rimNear} />
      <Book x={262} y={186} cover={c.covers[0]} scale={1.05} colors={c} />
      <Book x={304} y={190} cover={c.covers[1]} scale={1.05} colors={c} />
    </Svg>
  );
}

export default { Card, draw, palettes: PALETTES, road: ROAD };
