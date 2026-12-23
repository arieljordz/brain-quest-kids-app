import { StyleSheet, View } from 'react-native';
import { radius } from '../theme';
import { shade } from '../theme/shade';
import Gradient from './Gradient';

/**
 * A raised, toy-like piece (Phase 6.8): a face lit from above on a thick darker edge `depth` tall.
 * `pressed` sinks the face onto its edge without moving anything around it.
 */
export default function Raised({
  color,
  light = shade(color, 0.35),
  edge = shade(color, -0.3),
  depth = 4,
  round = radius.pill,
  pressed = false,
  style,
  faceStyle,
  children,
}) {
  return (
    <View style={[{ paddingBottom: depth }, style]}>
      <View style={[styles.edge, { top: depth, borderRadius: round, backgroundColor: edge }]} />
      <View
        style={[
          styles.face,
          { borderRadius: round, backgroundColor: color },
          pressed && { transform: [{ translateY: depth }] },
          faceStyle,
        ]}
      >
        <Gradient from={light} to={color} />
        {/* In a View so that bare drawings stay above the gradient on the web too. */}
        <View>{children}</View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  edge: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  face: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
