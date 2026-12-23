import { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

// Chunky, toy-like scenery pieces: flat colors, a lit side and a darker one. Each stands on (0, 0).

export function Tree({ x, y, scale = 1, colors: c }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${scale})`}>
      <Ellipse cx={3} cy={1} rx={15} ry={4} fill="#000" opacity={0.14} />
      <Rect x={-4} y={-15} width={8} height={16} rx={3} fill={c.trunk} />
      <Ellipse cy={-28} rx={15} ry={17} fill={c.treeDark} />
      <Ellipse cy={-32} rx={15} ry={16} fill={c.tree} />
      <Ellipse cx={-5} cy={-39} rx={4.5} ry={5.5} fill={c.treeLight} />
    </G>
  );
}

const gem = (x, w, h) => ({
  body: `M${x} ${-h}l${w} ${w}V0h${-2 * w}V${w - h}z`,
  dark: `M${x} ${-h}l${w} ${w}V0h${-w * 0.8}z`,
  light: `M${x} ${-h}l${-w} ${w}V0h${w * 0.55}z`,
});
const GEMS = [gem(-13, 6, 22), gem(13, 7, 26), gem(0, 10, 42)];

/** A cluster of three crystals with a soft glow around it. */
export function Crystals({ x, y, scale = 1, colors: c }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${scale})`}>
      <Ellipse cy={-16} rx={34} ry={30} fill={c.glow} opacity={0.16} />
      <Ellipse cy={-15} rx={24} ry={22} fill={c.glow} opacity={0.18} />
      {GEMS.map((g, i) => (
        <G key={i}>
          <Path d={g.body} fill={c.gem} />
          <Path d={g.dark} fill={c.gemDark} />
          <Path d={g.light} fill={c.gemLight} />
        </G>
      ))}
      <Ellipse rx={24} ry={5} fill={c.gemBase} />
    </G>
  );
}

export function Cloud({ x, y, scale = 1, color }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${scale})`} fill={color}>
      <Circle cx={-18} cy={-8} r={11} />
      <Circle cx={0} cy={-15} r={15} />
      <Circle cx={18} cy={-9} r={11} />
      <Rect x={-30} y={-12} width={60} height={14} rx={7} />
    </G>
  );
}

/** The sun, or the moon at night. */
export function SkyLight({ x, y, r, colors: c }) {
  return (
    <G>
      <Circle cx={x} cy={y} r={r * 1.7} fill={c.sun} opacity={0.18} />
      <Circle cx={x} cy={y} r={r * 1.32} fill={c.sun} opacity={0.28} />
      <Circle cx={x} cy={y} r={r} fill={c.sun} />
      {c.moon ? (
        <G fill={c.moon}>
          <Circle cx={x - r * 0.3} cy={y - r * 0.2} r={r * 0.22} />
          <Circle cx={x + r * 0.35} cy={y + r * 0.3} r={r * 0.16} />
        </G>
      ) : null}
    </G>
  );
}

/** A wavy strip from `y` down to `bottom`, with a lit top edge: a hill or a rock ledge. */
export function Ridge({ width, y, wave, bottom, fill, rim }) {
  const edge = `M-6 ${y}C${width * 0.3} ${y - wave} ${width * 0.6} ${y + wave} ${width + 6} ${y - wave * 0.4}`;
  return (
    <G>
      <Path d={`${edge}V${bottom}H-6z`} fill={fill} />
      <Path d={edge} fill="none" stroke={rim} strokeWidth={5} />
    </G>
  );
}
