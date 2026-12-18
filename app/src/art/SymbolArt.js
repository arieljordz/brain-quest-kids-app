import { View } from 'react-native';
import Svg, { Circle, G, Line, Polygon, Rect, Text as SvgText } from 'react-native-svg';
import { handAngles } from './symbols';

const INK = '#2D2A4A';

/** Draws what `symbolArt()` found: a clock face or a shape. Decorative: the tile is labelled. */
export default function SymbolArt({ art, size = 72 }) {
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={size} height={size} viewBox="0 0 100 100">
        {art.type === 'clock' ? <Clock hour={art.hour} minute={art.minute} /> : null}
        {art.type === 'shape' ? <Shape shape={art.shape} fill={art.fill} /> : null}
      </Svg>
    </View>
  );
}

/**
 * A clear analogue clock: all 12 numbers, a short thick hour hand and a long thin minute hand.
 * Both hands stop inside the numbers so no number is hidden.
 */
function Clock({ hour, minute }) {
  const angles = handAngles(hour, minute);
  const numbers = Array.from({ length: 12 }, (_, i) => {
    const n = i + 1;
    const a = (n * 30 * Math.PI) / 180;
    return { n, x: 50 + Math.sin(a) * 35, y: 50 - Math.cos(a) * 35 };
  });
  return (
    <G>
      <Circle cx={50} cy={50} r={46} fill="#FFFFFF" stroke={INK} strokeWidth={4} />
      {Array.from({ length: 60 }, (_, i) => {
        const a = (i * 6 * Math.PI) / 180;
        const long = i % 5 === 0;
        const r1 = long ? 40 : 42;
        return (
          <Line
            key={i}
            x1={50 + Math.sin(a) * r1}
            y1={50 - Math.cos(a) * r1}
            x2={50 + Math.sin(a) * 44}
            y2={50 - Math.cos(a) * 44}
            stroke={INK}
            strokeWidth={long ? 2 : 0.8}
            strokeLinecap="round"
          />
        );
      })}
      {numbers.map(({ n, x, y }) => (
        <SvgText
          key={n}
          x={x}
          y={y + 4}
          fontSize={11}
          fontWeight="bold"
          fill={INK}
          textAnchor="middle"
        >
          {n}
        </SvgText>
      ))}
      {/* Minute hand: long and thin. Hour hand: short and thick, in another colour. */}
      <Line
        x1={50}
        y1={50}
        x2={50}
        y2={22}
        stroke="#2BB3A3"
        strokeWidth={3.5}
        strokeLinecap="round"
        transform={`rotate(${angles.minute} 50 50)`}
      />
      <Line
        x1={50}
        y1={50}
        x2={50}
        y2={32}
        stroke="#7B4FD6"
        strokeWidth={6}
        strokeLinecap="round"
        transform={`rotate(${angles.hour} 50 50)`}
      />
      <Circle cx={50} cy={50} r={4} fill={INK} />
    </G>
  );
}

function Shape({ shape, fill }) {
  const common = { fill, stroke: INK, strokeWidth: 3, strokeLinejoin: 'round' };
  switch (shape) {
    case 'circle':
      return <Circle cx={50} cy={50} r={40} {...common} />;
    case 'square':
      return <Rect x={12} y={12} width={76} height={76} rx={4} {...common} />;
    case 'triangle':
      return <Polygon points="50,10 92,86 8,86" {...common} />;
    case 'rectangle':
      return <Rect x={6} y={28} width={88} height={44} rx={4} {...common} />;
    default:
      return null;
  }
}
