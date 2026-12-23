import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { besideCrystals } from './logic';
import { SKIES, addSky, blend, collector } from './parts';
import { Cloud, SkyLight } from './shapes';

// Atlas Isles (GDD §4): little islands, each a different land, joined by rope bridges, with boats
// between them. Every crystal has its own island; the last one lies on the horizon.

const PALETTES = {
  morning: {
    ...SKIES.morning,
    seaFar: '#7FD6E6',
    seaNear: '#2C93BE',
    foam: '#D8F6FA',
    shallow: '#A6EBEA',
    sand: '#F7DFA2',
    sandDark: '#C99B55',
    grass: '#7CC76A',
    grassDark: '#4E9A4B',
    trunk: '#8A5E3A',
    rock: '#8E9BB5',
    rockDark: '#6A7793',
    snow: '#FFFFFF',
    wall: '#FFF3DC',
    roof: '#E2793F',
    dune: '#F0B95E',
    sail: '#FFFFFF',
    hull: '#A84A17',
    lamp: '#FFE27A',
  },
  sunset: {
    ...SKIES.sunset,
    seaFar: '#F2A98A',
    seaNear: '#8C5486',
    foam: '#FFE0C4',
    shallow: '#F7BE9C',
    sand: '#FBD08E',
    sandDark: '#B0744A',
    grass: '#B7A24C',
    grassDark: '#83712F',
    trunk: '#6B4230',
    rock: '#A77C95',
    rockDark: '#7C5775',
    snow: '#FFE9DC',
    wall: '#FFE6C7',
    roof: '#B9472F',
    dune: '#E89A50',
    sail: '#FFF0DC',
    hull: '#7A3324',
    lamp: '#FFF0A0',
  },
  night: {
    ...SKIES.night,
    seaFar: '#2C4C8C',
    seaNear: '#122A57',
    foam: '#7FA5DA',
    shallow: '#3B68A6',
    sand: '#B7A88A',
    sandDark: '#6E6257',
    grass: '#2F7560',
    grassDark: '#1C4C44',
    trunk: '#45353C',
    rock: '#55608F',
    rockDark: '#3D466F',
    snow: '#D5DBF2',
    wall: '#C9C3D6',
    roof: '#8A4550',
    dune: '#A08458',
    sail: '#DCE1F4',
    hull: '#573042',
    lamp: '#FFE48A',
  },
};
const ROAD = {
  planks: true,
  open: '#E9C183',
  openEdge: '#7A4E28',
  openPebble: '#C08B4B',
  locked: '#B9B7C2',
  lockedEdge: '#62606F',
  lockedPebble: '#9997A5',
};
const SLOT = { width: 78, height: 74 };

/** A flat island around (0, 0), `r` wide to each side. */
function Island({ x, y, r, colors: c }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${r / 90})`}>
      <Ellipse cy={6} rx={104} ry={56} fill={c.shallow} opacity={0.55} />
      <Ellipse cy={9} rx={90} ry={45} fill={c.sandDark} />
      <Ellipse rx={90} ry={44} fill={c.sand} />
      <Ellipse cy={1} rx={74} ry={34} fill={c.grassDark} />
      <Ellipse cy={-3} rx={74} ry={33} fill={c.grass} />
    </G>
  );
}

function Palm({ x = 0, y = 0, scale = 1, colors: c }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${scale})`}>
      <Path d="M0 0Q7 -22 1 -42" fill="none" stroke={c.trunk} strokeWidth={6} />
      <G fill={c.grass} stroke={c.grassDark} strokeWidth={1.5}>
        <Path d="M1 -42Q-16 -56 -28 -38Q-12 -44 1 -42z" />
        <Path d="M1 -42Q18 -56 30 -38Q14 -44 1 -42z" />
        <Path d="M1 -42Q-10 -64 -24 -58Q-8 -54 1 -42z" />
        <Path d="M1 -42Q12 -64 26 -58Q10 -54 1 -42z" />
      </G>
      <Circle cx={-1} cy={-39} r={3.5} fill={c.hull} />
      <Circle cx={5} cy={-38} r={3.5} fill={c.hull} />
    </G>
  );
}

const Palms = ({ colors }) => (
  <G>
    <Palm x={-9} colors={colors} />
    <Palm x={14} y={3} scale={0.72} colors={colors} />
  </G>
);
const Mountain = ({ colors: c }) => (
  <G>
    <Path d="M-28 2L-2 -54L28 2z" fill={c.rock} />
    <Path d="M-2 -54L28 2H6z" fill={c.rockDark} />
    <Path d="M-2 -54L-12 -33L-5 -37L0 -31L5 -37L10 -32z" fill={c.snow} />
  </G>
);
const Lighthouse = ({ colors: c }) => (
  <G>
    <Path d="M-11 2L-7 -46H7L11 2z" fill={c.wall} />
    <Path d="M-10 -10L-9 -22H9L10 -10zM-8 -34L-7 -44H7L8 -34z" fill={c.roof} />
    <Rect x={-7} y={-57} width={14} height={11} fill={c.lamp} />
    <Path d="M-10 -57L0 -67L10 -57z" fill={c.roof} />
  </G>
);
const Desert = ({ colors: c }) => (
  <G>
    <Path d="M-32 3Q-14 -22 4 -8Q18 -18 32 3z" fill={c.dune} />
    <G stroke={c.grassDark} strokeWidth={8} strokeLinecap="round" fill="none">
      <Path d="M2 -4V-40" />
      <Path d="M2 -16H-10V-27M2 -22H14V-34" strokeWidth={6} />
    </G>
  </G>
);
const Hut = ({ colors: c }) => (
  <G>
    <Rect x={-16} y={-24} width={32} height={26} rx={3} fill={c.wall} />
    <Path d="M-6 2V-10A6 6 0 0 1 6 -10V2z" fill={c.trunk} />
    <Path d="M-24 -20Q-6 -34 0 -50Q6 -34 24 -20z" fill={c.dune} />
    <Path d="M-24 -20Q0 -14 24 -20" fill="none" stroke={c.sandDark} strokeWidth={4} />
  </G>
);

function Boat({ x, y, scale = 1, colors: c }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${scale})`}>
      <Ellipse cy={3} rx={36} ry={7} fill={c.foam} opacity={0.6} />
      <Rect x={-2} y={-56} width={4} height={44} fill={c.trunk} />
      <Path d="M4 -56Q30 -40 26 -18H4z" fill={c.sail} />
      <Path d="M-4 -48Q-22 -34 -20 -18H-4z" fill={c.roof} />
      <Path d="M-30 -14H30Q26 4 14 4H-14Q-26 4 -30 -14z" fill={c.hull} />
      <Path d="M-30 -14H30" stroke={c.sand} strokeWidth={4} strokeLinecap="round" />
    </G>
  );
}

const LANDS = [Palms, Mountain, null, Desert, Lighthouse, null, Hut]; // null: a boat

function Islet({ x, y, scale = 1, land: Land, colors }) {
  return (
    <G>
      <Island x={x} y={y} r={34 * scale} colors={colors} />
      <G transform={`translate(${x} ${y - 1}) scale(${scale})`}>
        <Land colors={colors} />
      </G>
    </G>
  );
}

function draw({ width: w, height: h, points, colors: c }) {
  const { items, add } = collector();
  const last = points[points.length - 1];
  const horizon = last.top + 24;
  addSky(add, { width: w, last, bottom: horizon + 4, colors: c, far: false });

  const bands = 9;
  const deep = (h - horizon) / bands;
  for (let i = 0; i < bands; i += 1) {
    const y = horizon + i * deep;
    const wave = i ? 14 : 0; // the horizon itself is straight
    const bottom = Math.min(h, y + deep + 20);
    add(
      `sea${i}`,
      y - 14,
      bottom,
      <Path
        d={`M0 ${y}C${w * 0.3} ${y - wave} ${w * 0.7} ${y + wave} ${w} ${y}V${bottom}H0z`}
        fill={blend(c.seaFar, c.seaNear, i / (bands - 1))}
      />,
    );
  }
  for (let y = horizon + 34, i = 0; y < h - 10; y += 38, i += 1) {
    const x = ((i * 0.618) % 1) * (w - 60) + 12;
    add(
      `wave${i}`,
      y - 8,
      y + 8,
      <Path
        d={`M${x} ${y}q9 -7 18 0t18 0`}
        fill="none"
        stroke={c.foam}
        strokeWidth={3}
        strokeLinecap="round"
        opacity={0.65}
      />,
    );
  }
  points.forEach((p, i) =>
    add(`isle${i}`, p.top - 30, p.top + 90, <Island x={p.left} y={p.top + 26} r={88} colors={c} />),
  );

  const spots = besideCrystals(points, w, { size: SLOT, most: w > 600 ? 2 : 1 });
  spots.forEach(({ x, y }, i) => {
    const land = LANDS[i % LANDS.length];
    add(
      `spot${i}`,
      y - 72,
      y + 24,
      land ? <Islet x={x} y={y} land={land} colors={c} /> : <Boat x={x} y={y} colors={c} />,
    );
  });
  return { items, twinkles: spots.map(({ x, y }) => ({ x: x + 30, y: y + 14 })) };
}

function Card() {
  const c = PALETTES.morning;
  return (
    <Svg width="100%" height="100%" viewBox="0 0 340 200" preserveAspectRatio="xMaxYMax slice">
      <Rect width={340} height={200} fill={c.sky[1]} />
      <SkyLight x={308} y={32} r={16} colors={c} />
      <Cloud x={256} y={38} scale={0.7} color={c.cloud} />
      <Rect y={78} width={340} height={122} fill={c.seaFar} />
      <Path d="M0 122Q170 108 340 124V200H0z" fill={blend(c.seaFar, c.seaNear, 0.4)} />
      <Path d="M0 164Q170 176 340 160V200H0z" fill={blend(c.seaFar, c.seaNear, 0.75)} />
      <Path d="M252 112Q282 140 312 164" fill="none" stroke={ROAD.openEdge} strokeWidth={11} />
      <Path
        d="M252 110Q282 138 312 162"
        fill="none"
        stroke={ROAD.open}
        strokeWidth={9}
        strokeDasharray="4 2"
      />
      <Islet x={256} y={106} scale={0.85} land={Mountain} colors={c} />
      <Islet x={302} y={170} scale={1.05} land={Palms} colors={c} />
      <Boat x={320} y={112} scale={0.5} colors={c} />
      <Path
        d="M236 158q7 -5 14 0t14 0M232 186q7 -5 14 0t14 0"
        fill="none"
        stroke={c.foam}
        strokeWidth={3}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export default { Card, draw, palettes: PALETTES, road: ROAD };
