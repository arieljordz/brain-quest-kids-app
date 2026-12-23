import { Circle, G, Path } from 'react-native-svg';
import { Cloud, Ridge, SkyLight } from './shapes';

// What the worlds' scenes share: the sky at each time of day and rolling hills.

export const SKIES = {
  morning: {
    sky: ['#8FD8F2', '#B5E8F5', '#DDF6F3'],
    sun: '#FFD45C',
    cloud: '#FFFFFF',
    peakFar: '#A9C4EE',
  },
  sunset: {
    sky: ['#F58A6B', '#FBB27A', '#FFDB9E'],
    sun: '#FFF0A8',
    cloud: '#FFE3D1',
    peakFar: '#D98AA6',
  },
  night: {
    sky: ['#141A46', '#1F2960', '#33407F'],
    sun: '#F4F0D8',
    moon: '#DAD4B4',
    stars: '#FFF6CF',
    cloud: '#4A578F',
    peakFar: '#34437F',
  },
};

/** A scene's drawings, back to front. `top` and `bottom` say which strips each one reaches. */
export function collector() {
  const items = [];
  const add = (key, top, bottom, el) => items.push({ key, top, bottom, el });
  return { items, add };
}

/** `#RRGGBB` between `a` (t = 0) and `b` (t = 1). */
export function blend(a, b, t) {
  const at = (hex, i) => parseInt(hex.slice(i, i + 2), 16);
  return `#${[1, 3, 5]
    .map((i) =>
      Math.round(at(a, i) + (at(b, i) - at(a, i)) * t)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}

/** The sky behind the last crystal, down to `bottom`; `far` adds distant peaks. */
export function addSky(add, { width: w, last, bottom, colors: c, far = true }) {
  c.sky.forEach((fill, i) => {
    const y = (bottom * i) / 3;
    add(
      `sky${i}`,
      y - 12,
      bottom,
      <Path
        d={`M0 ${i ? y : -10}C${w * 0.3} ${y - 12} ${w * 0.7} ${y + 12} ${w} ${y}V${bottom}H0z`}
        fill={fill}
      />,
    );
  });
  if (c.stars) {
    add(
      'stars',
      0,
      bottom,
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
  if (far) {
    add(
      'peaksFar',
      last.top - 60,
      bottom,
      <Path
        d={`M0 ${last.top + 10}L${w * 0.16} ${last.top - 48}L${w * 0.36} ${last.top + 40}L${w * 0.66} ${last.top + 30}L${w * 0.86} ${last.top - 30}L${w} ${last.top + 20}V${bottom}H0z`}
        fill={c.peakFar}
      />,
    );
  }
}

/** Rolling hills from `from` down to the bottom of the map, blending from far to near. */
export function addHills(add, { width, height, from, step = 132, colors: c }) {
  const count = Math.max(2, Math.ceil((height - from) / step));
  for (let i = 0; i < count; i += 1) {
    const y = from + i * step;
    const bottom = Math.min(height, y + step + 60);
    add(
      `hill${i}`,
      y - 26,
      bottom,
      <Ridge
        width={width}
        y={y}
        wave={i % 2 ? -20 : 20}
        bottom={bottom}
        fill={blend(c.hillFar, c.hillNear, i / (count - 1))}
        rim={blend(c.rimFar, c.rimNear, i / (count - 1))}
      />,
    );
  }
}
