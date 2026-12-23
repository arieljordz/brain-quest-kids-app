import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { colors } from '../theme';
import { shade } from '../theme/shade';

export const DISC_EDGE = 7;

const LOOKS = {
  lit: (color) => ({ ring: colors.accent, edge: colors.goldEdge, face: color }),
  next: (color) => ({ ring: color, edge: shade(color, -0.4), face: '#FFFFFF' }),
  locked: () => ({ ring: '#CFCAD9', edge: '#8A839C', face: '#E4E0EC' }),
};

/** A map crystal as a raised 3D disc (Phase 6.9a). `look`: 'lit', 'next' or 'locked'. */
export default function CrystalDisc({ look, color, size }) {
  const c = LOOKS[look](color);
  return (
    <Svg width={size} height={size + DISC_EDGE} viewBox={`0 0 76 ${76 + (DISC_EDGE * 76) / size}`}>
      <Circle cx={38} cy={38 + (DISC_EDGE * 76) / size} r={38} fill={c.edge} />
      <Circle cx={38} cy={38} r={38} fill={c.ring} />
      <Circle cx={38} cy={40} r={31} fill={shade(c.face, -0.18)} />
      <Circle cx={38} cy={41} r={30} fill={c.face} />
      {look === 'locked' ? (
        <>
          <Path d="M30 37v-6a8 8 0 0 1 16 0v6" fill="none" stroke="#7C7691" strokeWidth={5} />
          <Rect x={25} y={36} width={26} height={20} rx={5} fill="#7C7691" />
          <Circle cx={38} cy={45} r={3.5} fill="#E4E0EC" />
        </>
      ) : (
        <>
          <Path d="M20 36L28 25H48L56 36L38 59z" fill="#4CC3F0" />
          <Path d="M20 36L28 25L31 36L38 59z" fill="#A9E8FF" />
          <Path d="M28 25H48L45 36H31z" fill="#DDF7FF" />
          <Path d="M48 25L56 36L38 59L45 36z" fill="#1F93CC" />
          <Path
            d="M20 36L28 25H48L56 36L38 59z"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth={2.5}
            strokeLinejoin="round"
          />
        </>
      )}
    </Svg>
  );
}
