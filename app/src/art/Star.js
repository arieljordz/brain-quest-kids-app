import Svg, { G, Path } from 'react-native-svg';
import { colors } from '../theme';

const STAR = 'M16 3l3.6 7.2 8 1.1-5.8 5.6 1.4 7.9L16 21l-7.2 3.8 1.4-7.9-5.8-5.6 8-1.1z';

/** The game's 3D gold star (Phase 6.8), the same on every phone, unlike the ⭐ emoji. */
export default function Star({ size = 30 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32">
      <G strokeWidth={3} strokeLinejoin="round">
        <Path d={STAR} y={3} fill={colors.goldEdge} stroke={colors.goldEdge} />
        <Path d={STAR} fill="#FFC421" stroke="#FFC421" />
      </G>
      <Path
        d="M15 5l-3 6-6 1"
        fill="none"
        stroke="#FFF3C4"
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
