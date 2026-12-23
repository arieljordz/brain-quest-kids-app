import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { besideCrystals } from './logic';
import { SKIES, addHills, addSky, collector } from './parts';
import { Cloud, Ridge, SkyLight, Tree } from './shapes';

// Hearthvale (GDD §4): a cozy village of round-door cottages, gardens and a clock tower. The path
// climbs through the village to the tower on the hill.

const PALETTES = {
  morning: {
    ...SKIES.morning,
    peakFar: '#B8DDB8',
    hillFar: '#C4E59A',
    hillNear: '#7DB85E',
    rimFar: '#E6F7C8',
    rimNear: '#ABD98A',
    wall: '#FFF3DE',
    wallDark: '#E8CFA8',
    roofs: ['#D9577F', '#E08A3C', '#5E8FC9'],
    door: '#8A5232',
    window: '#A9E0F2',
    stone: '#D9CFC4',
    stoneDark: '#AFA294',
    soil: '#9A6B45',
    flowers: ['#F2557F', '#FFC93C', '#FFFFFF', '#9B6BDF'],
    trunk: '#80563A',
    tree: '#5DAA4E',
    treeDark: '#38783A',
    treeLight: '#A3DB86',
  },
  sunset: {
    ...SKIES.sunset,
    hillFar: '#F2C983',
    hillNear: '#A88B4C',
    rimFar: '#FFE7B5',
    rimNear: '#D6B871',
    wall: '#FFE3C2',
    wallDark: '#D9A878',
    roofs: ['#B8405F', '#C4652B', '#7A5C94'],
    door: '#6B3A28',
    window: '#FFE48A',
    stone: '#D9B7A2',
    stoneDark: '#A67F74',
    soil: '#7E4F38',
    flowers: ['#E8436B', '#FFD45C', '#FFEBD2', '#A35BA8'],
    trunk: '#6B4230',
    tree: '#C27A35',
    treeDark: '#864A22',
    treeLight: '#EDB168',
  },
  night: {
    ...SKIES.night,
    hillFar: '#3C6B5C',
    hillNear: '#20463F',
    rimFar: '#5F9A80',
    rimNear: '#3C7363',
    wall: '#A9A2C2',
    wallDark: '#7F789C',
    roofs: ['#7E3559', '#7B4A3C', '#3D4F8A'],
    door: '#4A2F3A',
    window: '#FFE07A',
    stone: '#7C7A9C',
    stoneDark: '#5A587B',
    soil: '#42333A',
    flowers: ['#B0527E', '#C9A24A', '#B9B6D6', '#7A5BB0'],
    trunk: '#3E2F3A',
    tree: '#2C6B50',
    treeDark: '#174234',
    treeLight: '#549C77',
  },
};
const ROAD = {
  open: '#F1E0CB',
  openEdge: '#93705A',
  openPebble: '#CFB59A',
  locked: '#B9B4BE',
  lockedEdge: '#6B6577',
  lockedPebble: '#A09AA8',
};
const SLOT = { width: 64, height: 62 };

function Cottage({ x, y, roof, scale = 1, colors: c }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${scale})`}>
      <Ellipse cx={3} cy={2} rx={32} ry={5} fill="#000" opacity={0.14} />
      <Rect x={11} y={-60} width={9} height={22} rx={2} fill={c.stoneDark} />
      <Rect x={-25} y={-32} width={50} height={34} rx={6} fill={c.wall} />
      <Rect x={-25} y={-32} width={50} height={8} fill={c.wallDark} />
      <Path d="M-33 -27Q-28 -56 0 -58Q28 -56 33 -27Q0 -36 -33 -27z" fill={roof} />
      <Path
        d="M-22 -38Q-14 -50 -2 -51"
        fill="none"
        stroke="#FFF"
        strokeOpacity={0.45}
        strokeWidth={4}
        strokeLinecap="round"
      />
      <Circle cx={-7} cy={-11} r={12} fill={c.stoneDark} />
      <Circle cx={-7} cy={-11} r={9.5} fill={c.door} />
      <Circle cx={-2} cy={-11} r={1.7} fill="#FFD45C" />
      <Circle cx={14} cy={-15} r={7} fill={c.wallDark} />
      <Circle cx={14} cy={-15} r={5} fill={c.window} />
    </G>
  );
}

function Garden({ x, y, scale = 1, colors: c }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${scale})`}>
      {[-24, -10].map((row, r) => (
        <G key={row}>
          <Rect x={-28} y={row} width={56} height={9} rx={4.5} fill={c.soil} />
          {[-21, -7, 7, 21].map((at, i) => (
            <G key={at}>
              <Path d={`M${at} ${row + 3}v-8`} stroke={c.treeDark} strokeWidth={2.5} />
              <Circle cx={at} cy={row - 7} r={5} fill={c.flowers[(i + r * 2) % 4]} />
              <Circle cx={at} cy={row - 7} r={1.8} fill={c.treeDark} />
            </G>
          ))}
        </G>
      ))}
      <Path
        d="M-30 6V-6M-18 6V-6M-6 6V-6M6 6V-6M18 6V-6M30 6V-6M-32 0H32"
        stroke={c.wall}
        strokeWidth={4}
        strokeLinecap="round"
      />
    </G>
  );
}

const Trees = ({ x, y, colors }) => (
  <G>
    <Tree x={x - 15} y={y} colors={colors} />
    <Tree x={x + 15} y={y + 3} scale={0.85} colors={colors} />
  </G>
);

function ClockTower({ x, y, scale = 1, colors: c }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${scale})`}>
      <Ellipse cx={3} cy={1} rx={30} ry={5} fill="#000" opacity={0.14} />
      <Path d="M-23 2L-19 -96H19L23 2z" fill={c.stone} />
      <Path d="M8 2L7 -96H19L23 2z" fill={c.stoneDark} />
      <Rect x={-25} y={-104} width={50} height={10} rx={4} fill={c.stoneDark} />
      <Path d="M-27 -102Q-8 -116 0 -148Q8 -116 27 -102z" fill={c.roofs[0]} />
      <Circle cy={-150} r={4} fill="#FFD45C" />
      <Circle cy={-74} r={16} fill={c.door} />
      <Circle cy={-74} r={13} fill="#FFF9E8" />
      <Path
        d="M0 -74V-83M0 -74L6 -70"
        stroke="#23203A"
        strokeWidth={2.6}
        strokeLinecap="round"
        fill="none"
      />
      <Rect x={-5} y={-48} width={10} height={16} rx={5} fill={c.window} />
      <Path d="M-9 2V-10A9 9 0 0 1 9 -10V2z" fill={c.door} />
    </G>
  );
}

function draw({ width: w, height: h, points, colors: c }) {
  const { items, add } = collector();
  const last = points[points.length - 1];
  addSky(add, { width: w, last, bottom: last.top + 130, colors: c });
  addHills(add, { width: w, height: h, from: last.top + 40, colors: c });
  const tower = { x: w * 0.17, y: last.top + 124 };
  add('tower', tower.y - 160, tower.y + 8, <ClockTower {...tower} colors={c} />);

  const lit = [];
  let homes = 0;
  besideCrystals(points, w, { size: SLOT, most: w > 600 ? 3 : 2 }).forEach(({ x, y }, i) => {
    const kind = i % 4;
    let el;
    if (kind === 1) el = <Garden x={x} y={y - 4} colors={c} />;
    else if (kind === 3) el = <Trees x={x} y={y} colors={c} />;
    else {
      el = <Cottage x={x} y={y} roof={c.roofs[homes % c.roofs.length]} colors={c} />;
      homes += 1;
      lit.push({ x: x + 14, y: y - 15 });
    }
    add(`plot${i}`, y - 64, y + 10, el);
  });
  return { items, twinkles: lit };
}

function Card() {
  const c = PALETTES.morning;
  return (
    <Svg width="100%" height="100%" viewBox="0 0 340 200" preserveAspectRatio="xMaxYMax slice">
      <Rect width={340} height={200} fill={c.sky[1]} />
      <Path d="M0 90C100 76 230 104 340 86V200H0z" fill={c.sky[2]} />
      <SkyLight x={256} y={32} r={15} colors={c} />
      <Cloud x={232} y={62} scale={0.6} color={c.cloud} />
      <Path d="M130 140Q220 66 340 100V200H130z" fill={c.peakFar} />
      <Ridge width={340} y={128} wave={16} bottom={200} fill={c.hillFar} rim={c.rimFar} />
      <ClockTower x={310} y={134} scale={0.76} colors={c} />
      <Cottage x={260} y={136} roof={c.roofs[2]} scale={0.72} colors={c} />
      <Ridge width={340} y={164} wave={-12} bottom={200} fill={c.hillNear} rim={c.rimNear} />
      <Cottage x={300} y={190} roof={c.roofs[0]} scale={0.95} colors={c} />
      <Tree x={250} y={190} scale={0.9} colors={c} />
    </Svg>
  );
}

export default { Card, draw, palettes: PALETTES, road: ROAD };
