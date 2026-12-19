import { useEffect } from 'react';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  Line,
  Path,
  Polygon,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

/**
 * The characters, drawn in code (GDD §3–4): Pip the lantern sprite, Professor Hoot (Numeria),
 * Scribble (Letterwood), Bramble (Sproutspire), Pebble (Atlas Isles) and Clover (Hearthvale). All are 100×100 drawings
 * scaled to `size`, and decorative for screen readers: the screen around them says who is
 * talking. Pass `bob` for a gentle float.
 */

const INK = '#2D2A4A';

function Drawing({ size, children }) {
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={size} height={size} viewBox="0 0 100 100">
        {children}
      </Svg>
    </View>
  );
}

/** Pip: a small glowing lantern sprite with a flame on top. */
export function Pip({ size = 64, bob = false }) {
  return (
    <Bob on={bob} size={size}>
      <Drawing size={size}>
        <Defs>
          <RadialGradient id="pipGlow" cx="50%" cy="55%" r="50%">
            <Stop offset="0" stopColor="#FFE58A" stopOpacity="0.9" />
            <Stop offset="1" stopColor="#FFE58A" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Circle cx={50} cy={56} r={46} fill="url(#pipGlow)" />
        <Path d="M50 6 C57 16 61 22 57 30 C55 34 45 34 43 30 C39 22 43 16 50 6 Z" fill="#F59E0B" />
        <Path
          d="M50 16 C53 22 54 25 52 29 C51 31 49 31 48 29 C46 25 47 22 50 16 Z"
          fill="#FFF3C4"
        />
        <Rect x={36} y={28} width={28} height={8} rx={3} fill="#7B4FD6" />
        <Rect
          x={28}
          y={34}
          width={44}
          height={46}
          rx={18}
          fill="#FFD166"
          stroke="#E0A000"
          strokeWidth={2}
        />
        <Circle cx={42} cy={54} r={4.5} fill={INK} />
        <Circle cx={58} cy={54} r={4.5} fill={INK} />
        <Circle cx={43.5} cy={52.5} r={1.5} fill="#FFFFFF" />
        <Circle cx={59.5} cy={52.5} r={1.5} fill="#FFFFFF" />
        <Ellipse cx={35} cy={63} rx={4} ry={3} fill="#FF8FAB" opacity={0.7} />
        <Ellipse cx={65} cy={63} rx={4} ry={3} fill="#FF8FAB" opacity={0.7} />
        <Path
          d="M44 64 Q50 70 56 64"
          stroke={INK}
          strokeWidth={2.5}
          strokeLinecap="round"
          fill="none"
        />
        <Rect x={38} y={78} width={24} height={6} rx={3} fill="#7B4FD6" />
        <Sparkle x={16} y={30} />
        <Sparkle x={86} y={42} small />
      </Drawing>
    </Bob>
  );
}

/** Professor Hoot: a purple owl with teal spectacles. */
export function ProfessorHoot({ size = 64, bob = false }) {
  return (
    <Bob on={bob} size={size}>
      <Drawing size={size}>
        <Polygon points="24,24 32,6 42,22" fill="#5B32B0" />
        <Polygon points="58,22 68,6 76,24" fill="#5B32B0" />
        <Ellipse cx={18} cy={62} rx={8} ry={18} fill="#5B32B0" />
        <Ellipse cx={82} cy={62} rx={8} ry={18} fill="#5B32B0" />
        <Ellipse cx={50} cy={56} rx={34} ry={38} fill="#7B4FD6" />
        <Ellipse cx={50} cy={70} rx={20} ry={21} fill="#D9CBF7" />
        <Path
          d="M42 66 Q45 69 48 66 M52 66 Q55 69 58 66 M46 74 Q49 77 52 74"
          stroke="#A98BE8"
          strokeWidth={1.5}
          fill="none"
          strokeLinecap="round"
        />
        <Circle cx={37} cy={43} r={12} fill="#FFFFFF" />
        <Circle cx={63} cy={43} r={12} fill="#FFFFFF" />
        <Circle cx={38} cy={44} r={5.5} fill={INK} />
        <Circle cx={62} cy={44} r={5.5} fill={INK} />
        <Circle cx={39.5} cy={42.5} r={1.8} fill="#FFFFFF" />
        <Circle cx={63.5} cy={42.5} r={1.8} fill="#FFFFFF" />
        <Circle cx={37} cy={43} r={13.5} fill="none" stroke="#2BB3A3" strokeWidth={3} />
        <Circle cx={63} cy={43} r={13.5} fill="none" stroke="#2BB3A3" strokeWidth={3} />
        <Path d="M48 40 Q50 37 52 40" stroke="#2BB3A3" strokeWidth={3} fill="none" />
        <Polygon points="45,54 55,54 50,63" fill="#F59E0B" />
        <Ellipse cx={42} cy={93} rx={6} ry={3} fill="#F59E0B" />
        <Ellipse cx={58} cy={93} rx={6} ry={3} fill="#F59E0B" />
      </Drawing>
    </Bob>
  );
}

/** Scribble: a cheerful fox in a green scarf, with a quill. */
export function Scribble({ size = 64, bob = false }) {
  return (
    <Bob on={bob} size={size}>
      <Drawing size={size}>
        <Polygon points="16,38 24,6 44,28" fill="#F97316" />
        <Polygon points="23,31 27,15 37,28" fill="#FED7AA" />
        <Polygon points="84,38 76,6 56,28" fill="#F97316" />
        <Polygon points="77,31 73,15 63,28" fill="#FED7AA" />
        <Ellipse cx={50} cy={52} rx={35} ry={30} fill="#F97316" />
        <Path d="M16 54 Q28 82 50 84 Q72 82 84 54 Q66 64 50 64 Q34 64 16 54 Z" fill="#FFF7ED" />
        <Ellipse cx={38} cy={47} rx={4} ry={5} fill={INK} />
        <Ellipse cx={62} cy={47} rx={4} ry={5} fill={INK} />
        <Circle cx={39.3} cy={45.5} r={1.4} fill="#FFFFFF" />
        <Circle cx={63.3} cy={45.5} r={1.4} fill="#FFFFFF" />
        <Ellipse cx={50} cy={67} rx={5} ry={3.5} fill={INK} />
        <Path
          d="M45 72 Q50 76 55 72"
          stroke={INK}
          strokeWidth={2}
          strokeLinecap="round"
          fill="none"
        />
        <Path d="M22 84 Q50 96 78 84 L80 96 Q50 106 20 96 Z" fill="#3F9B4A" />
        <G>
          <Path
            d="M82 62 C96 44 99 28 94 14 C84 26 78 42 82 62 Z"
            fill="#E8B04B"
            stroke="#B7791F"
            strokeWidth={1.5}
          />
          <Line x1={82} y1={62} x2={94} y2={16} stroke="#B7791F" strokeWidth={1.5} />
          <Line
            x1={82}
            y1={62}
            x2={79}
            y2={71}
            stroke={INK}
            strokeWidth={2.5}
            strokeLinecap="round"
          />
        </G>
      </Drawing>
    </Bob>
  );
}

/** Bramble: a curious hedgehog scientist with goggles on his forehead. */
export function Bramble({ size = 64, bob = false }) {
  return (
    <Bob on={bob} size={size}>
      <Drawing size={size}>
        <Polygon
          points="4,70 4.4,51.1 20.9,46.5 12.6,32.1 29.5,35.2 29.0,18.8 42.6,28.8 50.0,14.0 57.4,28.8 71.0,18.8 70.5,35.2 87.4,32.1 79.1,46.5 95.6,51.1 96,70"
          fill="#6B4423"
        />
        <Ellipse cx={50} cy={58} rx={36} ry={32} fill="#8B5A2B" />
        <Ellipse cx={50} cy={68} rx={26} ry={24} fill="#F5DEB3" />
        <Rect x={16} y={32} width={68} height={7} rx={3.5} fill="#2563A8" />
        <Circle cx={37} cy={36} r={10} fill="#2563A8" />
        <Circle cx={63} cy={36} r={10} fill="#2563A8" />
        <Circle cx={37} cy={36} r={7} fill="#BFE3FF" />
        <Circle cx={63} cy={36} r={7} fill="#BFE3FF" />
        <Circle cx={34.5} cy={33.5} r={2} fill="#FFFFFF" />
        <Circle cx={60.5} cy={33.5} r={2} fill="#FFFFFF" />
        <Circle cx={40} cy={58} r={4.5} fill={INK} />
        <Circle cx={60} cy={58} r={4.5} fill={INK} />
        <Circle cx={41.3} cy={56.6} r={1.5} fill="#FFFFFF" />
        <Circle cx={61.3} cy={56.6} r={1.5} fill="#FFFFFF" />
        <Ellipse cx={30} cy={68} rx={5} ry={3} fill="#F4A3A3" opacity={0.7} />
        <Ellipse cx={70} cy={68} rx={5} ry={3} fill="#F4A3A3" opacity={0.7} />
        <Ellipse cx={50} cy={70} rx={6} ry={4.5} fill={INK} />
        <Path
          d="M44 78 Q50 83 56 78"
          stroke={INK}
          strokeWidth={2}
          strokeLinecap="round"
          fill="none"
        />
        <Path d="M30 90 Q50 98 70 90 L70 100 L30 100 Z" fill="#8BC34A" />
      </Drawing>
    </Bob>
  );
}

/** Pebble: an old sea turtle explorer with a safari hat, a sea-blue scarf and a spyglass. */
export function Pebble({ size = 64, bob = false }) {
  return (
    <Bob on={bob} size={size}>
      <Drawing size={size}>
        <Ellipse cx={50} cy={70} rx={46} ry={27} fill="#2F7D5B" />
        <Polygon points="10,70 20,56 34,58 30,72" fill="#4FA37A" />
        <Polygon points="90,70 80,56 66,58 70,72" fill="#4FA37A" />
        <Polygon points="14,82 30,76 38,88 24,94" fill="#4FA37A" />
        <Polygon points="86,82 70,76 62,88 76,94" fill="#4FA37A" />
        <Ellipse cx={50} cy={54} rx={25} ry={23} fill="#A8CF7E" />
        <Ellipse cx={50} cy={64} rx={15} ry={10} fill="#C9E2A6" />
        <Ellipse cx={50} cy={32} rx={30} ry={6} fill="#B98A4A" />
        <Path d="M29 32 Q30 10 50 9 Q70 10 71 32 Z" fill="#E0C48A" />
        <Rect x={29} y={26} width={42} height={5} fill="#A84A17" />
        <Circle cx={41} cy={50} r={4.5} fill={INK} />
        <Circle cx={59} cy={50} r={4.5} fill={INK} />
        <Circle cx={42.3} cy={48.6} r={1.5} fill="#FFFFFF" />
        <Circle cx={60.3} cy={48.6} r={1.5} fill="#FFFFFF" />
        <Path
          d="M35 43 Q41 40 47 43 M53 43 Q59 40 65 43"
          stroke="#5E7F3E"
          strokeWidth={2}
          strokeLinecap="round"
          fill="none"
        />
        <Ellipse cx={33} cy={59} rx={4.5} ry={2.8} fill="#F4A3A3" opacity={0.6} />
        <Ellipse cx={67} cy={59} rx={4.5} ry={2.8} fill="#F4A3A3" opacity={0.6} />
        <Path
          d="M43 63 Q50 69 57 63"
          stroke={INK}
          strokeWidth={2}
          strokeLinecap="round"
          fill="none"
        />
        <Path d="M28 74 Q50 84 72 74 L70 82 Q50 91 30 82 Z" fill="#2BA6B8" />
        <G>
          <Line
            x1={68}
            y1={92}
            x2={92}
            y2={66}
            stroke="#B98A4A"
            strokeWidth={7}
            strokeLinecap="round"
          />
          <Line
            x1={84}
            y1={75}
            x2={94}
            y2={64}
            stroke="#8A6330"
            strokeWidth={9}
            strokeLinecap="round"
          />
          <Circle cx={95} cy={63} r={3.5} fill="#BFE3FF" />
          <Ellipse cx={70} cy={90} rx={7} ry={5} fill="#A8CF7E" />
        </G>
      </Drawing>
    </Bob>
  );
}

/** Clover: a kind, calm badger with a striped face, a daisy behind one ear and a honey sweater. */
export function Clover({ size = 64, bob = false }) {
  return (
    <Bob on={bob} size={size}>
      <Drawing size={size}>
        <Circle cx={25} cy={28} r={10} fill="#5E5A66" />
        <Circle cx={75} cy={28} r={10} fill="#5E5A66" />
        <Circle cx={25} cy={28} r={5.5} fill="#F4C6D0" />
        <Circle cx={75} cy={28} r={5.5} fill="#F4C6D0" />
        <Ellipse cx={50} cy={54} rx={35} ry={32} fill="#8E8A97" />
        <Ellipse cx={50} cy={60} rx={25} ry={26} fill="#F7F4F0" />
        <Ellipse cx={50} cy={36} rx={7} ry={15} fill="#F7F4F0" />
        <Path d="M31 28 Q24 46 33 62 Q41 67 44 57 Q43 40 37 27 Z" fill="#3B3742" />
        <Path d="M69 28 Q76 46 67 62 Q59 67 56 57 Q57 40 63 27 Z" fill="#3B3742" />
        <Circle cx={38} cy={52} r={5} fill="#FFFFFF" />
        <Circle cx={62} cy={52} r={5} fill="#FFFFFF" />
        <Circle cx={38.5} cy={52.5} r={3.2} fill={INK} />
        <Circle cx={61.5} cy={52.5} r={3.2} fill={INK} />
        <Circle cx={39.5} cy={51.3} r={1.1} fill="#FFFFFF" />
        <Circle cx={62.5} cy={51.3} r={1.1} fill="#FFFFFF" />
        <Ellipse cx={30} cy={70} rx={5} ry={3} fill="#F4A3A3" opacity={0.7} />
        <Ellipse cx={70} cy={70} rx={5} ry={3} fill="#F4A3A3" opacity={0.7} />
        <Ellipse cx={50} cy={69} rx={6} ry={4.5} fill={INK} />
        <Path
          d="M43 77 Q50 83 57 77"
          stroke={INK}
          strokeWidth={2}
          strokeLinecap="round"
          fill="none"
        />
        <G>
          <Circle cx={82} cy={14} r={3.5} fill="#FFFFFF" />
          <Circle cx={88} cy={19} r={3.5} fill="#FFFFFF" />
          <Circle cx={86} cy={26} r={3.5} fill="#FFFFFF" />
          <Circle cx={78} cy={26} r={3.5} fill="#FFFFFF" />
          <Circle cx={76} cy={19} r={3.5} fill="#FFFFFF" />
          <Circle cx={82} cy={20.5} r={3} fill="#F2B544" />
        </G>
        <Path d="M22 92 Q50 80 78 92 L78 100 L22 100 Z" fill="#F2B544" />
        <Path d="M38 88 Q50 85 62 88 L60 100 L40 100 Z" fill="#FFF3D6" />
      </Drawing>
    </Bob>
  );
}

const GUIDES = {
  'professor-hoot': ProfessorHoot,
  scribble: Scribble,
  bramble: Bramble,
  pebble: Pebble,
  clover: Clover,
};

/** A world's guide by its content ID; Pip if the world has none drawn yet. */
export function Guide({ id, size, bob }) {
  const Drawn = GUIDES[id] ?? Pip;
  return <Drawn size={size} bob={bob} />;
}

function Sparkle({ x, y, small = false }) {
  const s = small ? 4 : 6;
  return (
    <Path
      d={`M${x} ${y - s} L${x + s / 3} ${y - s / 3} L${x + s} ${y} L${x + s / 3} ${y + s / 3} L${x} ${y + s} L${x - s / 3} ${y + s / 3} L${x - s} ${y} L${x - s / 3} ${y - s / 3} Z`}
      fill="#FFF3C4"
    />
  );
}

/** A slow up-and-down float, off when the phone asks for reduced motion. */
function Bob({ on, size, children }) {
  const reduceMotion = useReducedMotion();
  const y = useSharedValue(0);
  const moving = on && !reduceMotion;
  useEffect(() => {
    if (!moving) return;
    const rise = Math.max(2, size * 0.04);
    y.set(
      withRepeat(
        withSequence(
          withTiming(-rise, { duration: 1100, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 1100, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
      ),
    );
  }, [moving, size, y]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.get() }] }));
  if (!moving) return children;
  return <Animated.View style={style}>{children}</Animated.View>;
}
