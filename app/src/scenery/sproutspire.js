import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { rowsOf } from './logic';
import { SKIES, addSky, blend, collector } from './parts';
import { Cloud, Ridge, SkyLight } from './shapes';

// Sproutspire (GDD §4): a giant sprouting tree-tower full of greenhouses, weather vanes and little
// gadgets. The path winds up the trunk from the garden to the crown.

const PALETTES = {
  morning: {
    ...SKIES.morning,
    air: '#C6EEDC',
    bark: '#A97B4F',
    barkLight: '#C79A68',
    barkDark: '#83592F',
    leaf: '#7CC04B',
    leafDark: '#4C8F33',
    leafLight: '#B4E37E',
    ground: '#6DB850',
    groundRim: '#A9DE85',
    glass: '#BDF0F5',
    glassLight: '#EFFFFF',
    frame: '#3A8DDE',
    metal: '#F2B43C',
    metalDark: '#B27A17',
    window: '#FFE9A0',
  },
  sunset: {
    ...SKIES.sunset,
    air: '#F9C9A0',
    bark: '#945A41',
    barkLight: '#BC7B57',
    barkDark: '#6B3B2C',
    leaf: '#C99A3D',
    leafDark: '#8F6428',
    leafLight: '#F2CC74',
    ground: '#A58B3F',
    groundRim: '#DDBF6E',
    glass: '#FFDDB0',
    glassLight: '#FFF6E0',
    frame: '#B4573F',
    metal: '#FFC95C',
    metalDark: '#A8641F',
    window: '#FFF0A8',
  },
  night: {
    ...SKIES.night,
    air: '#2D4A78',
    bark: '#4F3F52',
    barkLight: '#6B5768',
    barkDark: '#362A3E',
    leaf: '#2F7A5A',
    leafDark: '#1A4E40',
    leafLight: '#58AE7F',
    ground: '#1F5448',
    groundRim: '#3E8A70',
    glass: '#FFE7A0',
    glassLight: '#FFF9DC',
    frame: '#2A5C9C',
    metal: '#C9A24A',
    metalDark: '#7A5E2A',
    window: '#FFE48A',
  },
};
const ROAD = {
  open: '#F4DDAE',
  openEdge: '#5E3F25',
  openPebble: '#D2A96C',
  locked: '#BDB9C2',
  lockedEdge: '#5F5A6B',
  lockedPebble: '#A29DAA',
};
const SLOT = { width: 70, height: 72 };

/** A big leaf that holds something up. */
function LeafLedge({ colors: c }) {
  return (
    <G>
      <Path d="M-36 0Q0 -14 36 0Q0 24 -36 0z" fill={c.leafDark} />
      <Path d="M-36 -3Q0 -17 36 -3Q0 16 -36 -3z" fill={c.leaf} />
      <Path d="M-28 -3Q0 -9 28 -3" fill="none" stroke={c.leafLight} strokeWidth={2.5} />
    </G>
  );
}

function Greenhouse({ colors: c }) {
  return (
    <G>
      <Path d="M-24 -4V-24A24 24 0 0 1 24 -24V-4z" fill={c.glass} />
      <Path d="M-16 -6Q-14 -24 -6 -14Q-4 -30 4 -16Q12 -26 15 -6z" fill={c.leaf} />
      <Path d="M-17 -28A18 18 0 0 1 -6 -41" fill="none" stroke={c.glassLight} strokeWidth={4} />
      <Path
        d="M-24 -4V-24A24 24 0 0 1 24 -24V-4zM0 -48V-4M-24 -24H24"
        fill="none"
        stroke={c.frame}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <Circle cy={-51} r={4} fill={c.metal} />
    </G>
  );
}

function WeatherVane({ colors: c }) {
  return (
    <G>
      <Path d="M-14 -4L-8 -22H8L14 -4z" fill={c.barkLight} />
      <Rect x={-2} y={-58} width={4} height={38} fill={c.metalDark} />
      <Path d="M-22 -46H12M12 -54L24 -46L12 -38z" stroke={c.metal} strokeWidth={4} fill={c.metal} />
      <Path d="M-26 -54L-16 -46L-26 -38z" fill={c.metal} />
      <Circle cy={-62} r={5} fill={c.frame} />
    </G>
  );
}

function Gadget({ colors: c }) {
  const gear = (x, y, r) => (
    <G transform={`translate(${x} ${y})`}>
      <G stroke={c.metal} strokeWidth={r * 0.45}>
        {[0, 45, 90, 135].map((deg) => (
          <Path key={deg} d={`M0 ${-r * 1.25}V${r * 1.25}`} transform={`rotate(${deg})`} />
        ))}
      </G>
      <Circle r={r} fill={c.metal} />
      <Circle r={r * 0.45} fill={c.metalDark} />
    </G>
  );
  return (
    <G>
      <Rect x={-22} y={-24} width={44} height={21} rx={5} fill={c.frame} />
      <Circle cx={12} cy={-13} r={5} fill={c.window} />
      {gear(-9, -31, 13)}
      {gear(12, -38, 9)}
    </G>
  );
}

function BigFlower({ colors: c }) {
  return (
    <G>
      <Path d="M0 -4Q-4 -22 0 -36" fill="none" stroke={c.leafDark} strokeWidth={5} />
      <Path d="M-1 -14Q-20 -26 -22 -10Q-10 -4 -1 -14z" fill={c.leafLight} />
      {[0, 60, 120, 180, 240, 300].map((deg) => (
        <Ellipse
          key={deg}
          cy={-11}
          rx={6.5}
          ry={10}
          fill="#F58FB0"
          transform={`translate(0 -42) rotate(${deg})`}
        />
      ))}
      <Circle cy={-42} r={8} fill={c.metal} />
    </G>
  );
}

const THINGS = [Greenhouse, WeatherVane, BigFlower, Gadget];

function OnLeaf({ x, y, scale = 1, thing: Thing, colors }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${scale})`}>
      <LeafLedge colors={colors} />
      <Thing colors={colors} />
    </G>
  );
}

/** The crown: puffs of leaves across the whole width, `y` at their middle. */
function Crown({ width: w, y, colors: c }) {
  const n = Math.max(5, Math.round(w / 84));
  const puffs = (dy, r, fill, shift) =>
    Array.from({ length: n + 1 }, (_, i) => (
      <Circle
        key={`${dy}${i}`}
        cx={((i + shift) * w) / n}
        cy={y + dy + (i % 2 ? 12 : -6)}
        r={r}
        fill={fill}
      />
    ));
  return (
    <G>
      {puffs(34, 60, c.leafDark, 0)}
      {puffs(4, 58, c.leaf, 0.5)}
      {puffs(-26, 20, c.leafLight, 0.3)}
      {puffs(24, 14, c.leafLight, 0.7)}
    </G>
  );
}

function draw({ width: w, height: h, points, colors: c }) {
  const { items, add } = collector();
  const last = points[points.length - 1];
  const crownY = last.top + 92;
  const mid = w / 2;

  // Air all the way down behind the trunk.
  const airTop = last.top + 60;
  const bands = 6;
  for (let i = 0; i < bands; i += 1) {
    const y = airTop + ((h - airTop) * i) / bands;
    add(
      `air${i}`,
      y - 14,
      h,
      <Path
        d={`M0 ${y}C${w * 0.3} ${y - 14} ${w * 0.7} ${y + 14} ${w} ${y}V${Math.min(h, y + (h - airTop) / bands + 20)}H0z`}
        fill={blend(c.sky[2], c.air, i / (bands - 1))}
      />,
    );
  }
  addSky(add, { width: w, last, bottom: airTop + 6, colors: c, far: false });
  [0.3, 0.42, 0.55, 0.68, 0.8].forEach((f, i) =>
    add(
      `puff${i}`,
      h * f - 30,
      h * f + 10,
      <Cloud x={i % 2 ? w * 0.95 : w * 0.05} y={h * f} scale={0.9} color={c.cloud} />,
    ),
  );

  // The trunk, wider toward its roots, with grain and little lit windows.
  const half = (y) => w * (0.27 + 0.11 * ((y - crownY) / (h - crownY)));
  const base = h - 70;
  const side = (d, inset = 0) => {
    const x = (y) => mid + d * (half(y) - inset);
    return [x(crownY), x(base - 90), x(base)];
  };
  const [l0, l1, l2] = side(-1);
  const [r0, r1, r2] = side(1);
  add(
    'trunk',
    crownY,
    h,
    <G>
      <Path
        d={`M${l0} ${crownY}L${l1} ${base - 90}Q${l2} ${base} ${l2 - w * 0.12} ${h}H${r2 + w * 0.12}Q${r2} ${base} ${r1} ${base - 90}L${r0} ${crownY}z`}
        fill={c.bark}
      />
      <Path
        d={`M${r0 - 26} ${crownY}L${r1 - 34} ${base - 90}Q${r2 - 30} ${base} ${r2 + w * 0.04} ${h}H${r2 + w * 0.12}Q${r2} ${base} ${r1} ${base - 90}L${r0} ${crownY}z`}
        fill={c.barkDark}
      />
      <Path
        d={`M${l0 + 9} ${crownY}L${l1 + 9} ${base - 90}`}
        stroke={c.barkLight}
        strokeWidth={9}
        fill="none"
      />
    </G>,
  );
  for (let y = crownY + 110, i = 0; y < base - 60; y += 74, i += 1) {
    const x = mid + (((i * 37) % 100) / 100 - 0.5) * half(y) * 1.3;
    add(
      `grain${i}`,
      y - 24,
      y + 24,
      <Path
        d={`M${x} ${y - 20}Q${x + 7} ${y} ${x} ${y + 20}`}
        stroke={i % 2 ? c.barkDark : c.barkLight}
        strokeWidth={4}
        strokeLinecap="round"
        fill="none"
      />,
    );
  }
  add('crown', crownY - 70, crownY + 110, <Crown width={w} y={crownY} colors={c} />);
  // The sprout at the very top.
  add(
    'sprout',
    last.top - 70,
    last.top + 40,
    <G transform={`translate(${last.left} ${last.top + 20})`}>
      <Path d="M0 0Q-70 -8 -84 -66Q-22 -62 0 0z" fill={c.leafDark} />
      <Path d="M0 0Q70 -8 84 -66Q22 -62 0 0z" fill={c.leaf} />
      <Path
        d="M-8 -8Q-40 -26 -66 -54M8 -8Q40 -26 66 -54"
        fill="none"
        stroke={c.leafLight}
        strokeWidth={4}
        strokeLinecap="round"
      />
    </G>,
  );

  // The garden at its foot.
  add(
    'garden',
    h - 74,
    h,
    <Ridge width={w} y={h - 48} wave={16} bottom={h} fill={c.ground} rim={c.groundRim} />,
  );

  const things = rowsOf(points, w, {
    from: crownY + 190,
    to: h - 24,
    step: 96,
    size: SLOT,
    most: w > 600 ? 2 : 1,
  });
  things.forEach(({ x, y }, i) =>
    add(
      `thing${i}`,
      y - 72,
      y + 14,
      <OnLeaf x={x} y={y} thing={THINGS[i % THINGS.length]} colors={c} />,
    ),
  );
  return { items, twinkles: things.map(({ x, y }) => ({ x: x - 12, y: y - 38 })) };
}

function Card() {
  const c = PALETTES.morning;
  return (
    <Svg width="100%" height="100%" viewBox="0 0 340 200" preserveAspectRatio="xMaxYMax slice">
      <Rect width={340} height={200} fill={c.sky[1]} />
      <Path d="M0 100C100 86 230 114 340 96V200H0z" fill={c.sky[2]} />
      <SkyLight x={318} y={26} r={13} colors={c} />
      <Path d="M254 60H298L306 170Q308 190 326 200H228Q246 190 248 170z" fill={c.bark} />
      <Path d="M284 60H298L306 170Q308 190 326 200H304Q290 180 290 160z" fill={c.barkDark} />
      <Circle cx={270} cy={112} r={8} fill={c.barkDark} />
      <Circle cx={270} cy={112} r={5.5} fill={c.window} />
      <G>
        <Circle cx={246} cy={66} r={24} fill={c.leafDark} />
        <Circle cx={308} cy={66} r={24} fill={c.leafDark} />
        <Circle cx={262} cy={46} r={26} fill={c.leaf} />
        <Circle cx={294} cy={48} r={26} fill={c.leaf} />
        <Circle cx={256} cy={36} r={8} fill={c.leafLight} />
        <Circle cx={292} cy={36} r={7} fill={c.leafLight} />
      </G>
      <OnLeaf x={318} y={128} scale={0.62} thing={Greenhouse} colors={c} />
      <Ridge width={340} y={182} wave={10} bottom={200} fill={c.ground} rim={c.groundRim} />
      <G transform="translate(238 190) scale(0.6)">
        <BigFlower colors={c} />
      </G>
      <G transform="translate(322 192) scale(0.62)">
        <WeatherVane colors={c} />
      </G>
    </Svg>
  );
}

export default { Card, draw, palettes: PALETTES, road: ROAD };
