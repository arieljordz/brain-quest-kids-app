import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { rowsOf } from './logic';
import { Cloud, Crystals, Ridge, SkyLight, Tree } from './shapes';

// Numeria (GDD §4): a number forest where the trees grow in counted rows, below glowing crystal
// caves. The path climbs from the forest through the caves to a peak under the open sky.

const PALETTES = {
  morning: {
    sky: ['#8FD8F2', '#B5E8F5', '#DDF6F3'],
    sun: '#FFD45C',
    cloud: '#FFFFFF',
    peakFar: '#A9C4EE',
    rock: '#9C86DE',
    rockRim: '#C6B6F5',
    rockDark: '#7C63C6',
    cave: '#43327A',
    caveBack: '#523F90',
    caveWall: '#2E2159',
    caveRim: '#66519F',
    hills: ['#A3E3B4', '#86D7A0', '#6CCB8F', '#57BD80', '#46AE74'],
    hillRim: '#C9F2CF',
    trunk: '#7A5236',
    tree: '#2BB3A3',
    treeDark: '#137064',
    treeLight: '#7FE0D2',
  },
  sunset: {
    sky: ['#F58A6B', '#FBB27A', '#FFDB9E'],
    sun: '#FFF0A8',
    cloud: '#FFE3D1',
    peakFar: '#D98AA6',
    rock: '#A8649F',
    rockRim: '#E39CC0',
    rockDark: '#834A85',
    cave: '#4B2A62',
    caveBack: '#5E3575',
    caveWall: '#331B49',
    caveRim: '#7A4A8C',
    hills: ['#F3C56F', '#E3B25F', '#CBA355', '#AE964F', '#92894B'],
    hillRim: '#FFE0A0',
    trunk: '#6B4230',
    tree: '#D9803F',
    treeDark: '#9A4F2A',
    treeLight: '#F8B877',
  },
  night: {
    sky: ['#141A46', '#1F2960', '#33407F'],
    sun: '#F4F0D8',
    moon: '#DAD4B4',
    stars: '#FFF6CF',
    cloud: '#4A578F',
    peakFar: '#34437F',
    rock: '#4B4A93',
    rockRim: '#7F7FCB',
    rockDark: '#373674',
    cave: '#1E1A4A',
    caveBack: '#2A2460',
    caveWall: '#141034',
    caveRim: '#3F3880',
    hills: ['#2F6A74', '#295F6A', '#245460', '#1F4A56', '#1A404C'],
    hillRim: '#4C8F96',
    trunk: '#3E2F3A',
    tree: '#1F7F7C',
    treeDark: '#0F4B50',
    treeLight: '#4FB8AE',
  },
};

const GEM = {
  gem: '#8F63E8',
  gemDark: '#6A3FC0',
  gemLight: '#C9AEFF',
  gemBase: '#6A3FC0',
  glow: '#B99AF5',
};
const TEAL_GEM = {
  gem: '#35C4B4',
  gemDark: '#1B8F88',
  gemLight: '#A5F2E6',
  gemBase: '#1B8F88',
  glow: '#6FE8DA',
};
const ROAD = {
  open: '#F3D9A4',
  openEdge: '#8A6236',
  openPebble: '#DDB978',
  locked: '#B9B2C6',
  lockedEdge: '#6C6480',
  lockedPebble: '#A39BB3',
};

const TREE = { width: 32, height: 48 };
const CLUSTER = { width: 54, height: 46 };

/** Everything drawn on a Numeria map, back to front: `[{ key, top, bottom, el }]`. */
function draw({ width: w, height: h, points, colors: c }) {
  const items = [];
  const add = (key, top, bottom, el) => items.push({ key, top, bottom, el });

  const last = points[points.length - 1];
  const caveTop = h * 0.27;
  const forestTop = h * 0.6;

  // The peak and its sky.
  const skyBottom = last.top + 130;
  c.sky.forEach((fill, i) => {
    const y = (skyBottom * i) / 3;
    add(
      `sky${i}`,
      y - 12,
      skyBottom,
      <Path
        d={`M0 ${i ? y : -10}C${w * 0.3} ${y - 12} ${w * 0.7} ${y + 12} ${w} ${y}V${skyBottom}H0z`}
        fill={fill}
      />,
    );
  });
  if (c.stars) {
    add(
      'stars',
      0,
      skyBottom,
      <G fill={c.stars}>
        {Array.from({ length: 22 }, (_, i) => (
          <Circle
            key={i}
            cx={((i * 0.618 + 0.07) % 1) * w}
            cy={((i * i * 0.37 + 0.05) % 1) * (last.top + 20)}
            r={i % 3 ? 1.3 : 2.2}
          />
        ))}
      </G>,
    );
  }
  add('sun', 0, 160, <SkyLight x={w * 0.82} y={64} r={24} colors={c} />);
  add('cloud1', 20, 90, <Cloud x={w * 0.2} y={66} color={c.cloud} />);
  add('cloud2', 70, 150, <Cloud x={w * 0.88} y={136} scale={0.8} color={c.cloud} />);
  add(
    'peaksFar',
    last.top - 60,
    skyBottom,
    <Path
      d={`M0 ${last.top + 10}L${w * 0.16} ${last.top - 48}L${w * 0.36} ${last.top + 40}L${w * 0.66} ${last.top + 30}L${w * 0.86} ${last.top - 30}L${w} ${last.top + 20}V${skyBottom}H0z`}
      fill={c.peakFar}
    />,
  );
  const peak = { x: last.left, y: last.top - 26 };
  add(
    'peak',
    peak.y,
    caveTop + 30,
    <G>
      <Path
        d={`M${peak.x} ${peak.y}L${w * 0.82} ${last.top + 96}L${w} ${last.top + 116}V${caveTop + 20}H0V${last.top + 124}L${w * 0.16} ${last.top + 100}z`}
        fill={c.rock}
      />
      <Path
        d={`M${peak.x} ${peak.y}L${w * 0.82} ${last.top + 96}L${w} ${last.top + 116}V${last.top + 190}L${w * 0.7} ${last.top + 150}z`}
        fill={c.rockDark}
      />
      <Path
        d={`M0 ${last.top + 124}L${w * 0.16} ${last.top + 100}L${peak.x} ${peak.y}`}
        fill="none"
        stroke={c.rockRim}
        strokeWidth={5}
        strokeLinejoin="round"
      />
    </G>,
  );

  // The caves: a dark hollow with rock walls, and ledges further back.
  add(
    'cave',
    caveTop,
    forestTop + 60,
    <Rect x={0} y={caveTop} width={w} height={forestTop + 60 - caveTop} fill={c.cave} />,
  );
  [0.36, 0.47, 0.56].forEach((f, i) =>
    add(
      `ledge${i}`,
      h * f - 24,
      forestTop + 60,
      <Ridge
        width={w}
        y={h * f}
        wave={i % 2 ? -18 : 18}
        bottom={forestTop + 60}
        fill={i % 2 ? c.cave : c.caveBack}
        rim={c.caveRim}
      />,
    ),
  );
  const wall = (side) => {
    const x = (d) => (side < 0 ? d : w - d);
    const span = forestTop - caveTop;
    const at = (f) => caveTop + span * f;
    return `M${x(0)} ${at(0)}H${x(w * 0.12)}Q${x(2)} ${at(0.2)} ${x(w * 0.06)} ${at(0.4)}T${x(w * 0.04)} ${at(0.75)}T${x(w * 0.1)} ${at(1.1)}H${x(0)}z`;
  };
  add(
    'walls',
    caveTop,
    forestTop + 60,
    <G fill={c.caveWall}>
      <Path d={wall(-1)} />
      <Path d={wall(1)} />
    </G>,
  );
  // The rock above ends in stalactites.
  const teeth = Math.max(8, Math.round(w / 44));
  const tooth = w / teeth;
  add(
    'stalactites',
    caveTop - 20,
    caveTop + 70,
    <Path
      d={`M0 ${caveTop - 1}${Array.from({ length: teeth }, (_, i) => {
        const drop = 18 + ((i * 29) % 34);
        return `L${(i + 0.5) * tooth} ${caveTop + 20 + drop}L${(i + 1) * tooth} ${caveTop + 12}`;
      }).join('')}V${caveTop - 1}z`}
      fill={c.rock}
    />,
  );

  // The number forest: hills, each nearer one darker.
  c.hills.forEach((fill, i) => {
    const step = (h - forestTop) / c.hills.length;
    const y = forestTop + 20 + i * step;
    add(
      `hill${i}`,
      y - 26,
      Math.min(h, y + step + 60),
      <Ridge
        width={w}
        y={y}
        wave={i % 2 ? -20 : 20}
        bottom={Math.min(h, y + step + 60)}
        fill={fill}
        rim={c.hillRim}
      />,
    );
  });

  const clusters = rowsOf(points, w, {
    from: caveTop + 100,
    to: forestTop,
    step: 74,
    size: CLUSTER,
    most: 1,
  });
  const onPeak = rowsOf(points, w, {
    from: last.top + 190,
    to: caveTop - 6,
    step: 80,
    size: CLUSTER,
    most: 1,
  });
  [...onPeak, ...clusters].forEach(({ x, y }, i) =>
    add(
      `gem${i}`,
      y - 60,
      y + 24,
      <Crystals x={x} y={y} scale={[1, 0.8, 1.15][i % 3]} colors={i % 2 ? TEAL_GEM : GEM} />,
    ),
  );
  rowsOf(points, w, { from: forestTop + 84, to: h - 10, step: 66, size: TREE }).forEach(
    ({ x, y }) => add(`tree${x}-${y}`, y - 52, y + 8, <Tree x={x} y={y} colors={c} />),
  );

  return { items, twinkles: clusters.map(({ x, y }) => ({ x: x - 4, y: y - 34 })) };
}

/** Numeria's card on Choose a world: the same place in the morning. The left side sits under text. */
function Card() {
  const c = PALETTES.morning;
  return (
    <Svg width="100%" height="100%" viewBox="0 0 340 200" preserveAspectRatio="xMaxYMax slice">
      <Rect width={340} height={200} fill={c.sky[1]} />
      <Path d="M0 90C100 76 230 104 340 86V200H0z" fill={c.sky[2]} />
      <SkyLight x={304} y={34} r={16} colors={c} />
      <Cloud x={236} y={40} scale={0.7} color={c.cloud} />
      <Path d="M90 150L150 70L196 120L250 50L340 140V200H90z" fill={c.peakFar} />
      <Path d="M150 170L276 62L340 130V200H150z" fill={c.rock} />
      <Path d="M276 62L340 130V200L290 140z" fill={c.rockDark} />
      <Path d="M246 152Q250 112 276 110T306 152z" fill={c.cave} />
      <Crystals x={276} y={150} scale={0.62} colors={TEAL_GEM} />
      <Crystals x={322} y={140} scale={0.7} colors={GEM} />
      <Ridge width={340} y={156} wave={14} bottom={200} fill={c.hills[1]} rim={c.hillRim} />
      <Ridge width={340} y={180} wave={-12} bottom={200} fill={c.hills[3]} rim={c.hills[1]} />
      {[226, 256, 286, 316].map((x) => (
        <Tree key={x} x={x} y={190} scale={0.86} colors={c} />
      ))}
    </Svg>
  );
}

export default { Card, draw, palettes: PALETTES, road: ROAD };
