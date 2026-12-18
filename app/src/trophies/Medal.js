import { StyleSheet, View } from 'react-native';
import { Text } from '../components';
import { colors, radius } from '../theme';

/**
 * A badge's medal: its emoji on a gold circle. A locked badge is a grey silhouette, its emoji
 * faded, so the child can tell what's still to earn (GDD §11). Drawn art comes in 4.5.
 */
export default function Medal({ badge, locked = false, size = 72 }) {
  const fontSize = Math.round(size * 0.5);
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.medal,
        {
          width: size,
          height: size,
          borderWidth: Math.max(3, Math.round(size * 0.06)),
        },
        locked ? styles.locked : styles.unlocked,
      ]}
    >
      <Text style={[{ fontSize, lineHeight: Math.round(fontSize * 1.25) }, locked && styles.faded]}>
        {badge?.emoji ?? '🏅'}
      </Text>
      {locked ? (
        <View style={styles.lock}>
          <Text style={styles.lockIcon}>🔒</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  medal: {
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unlocked: {
    backgroundColor: colors.accentSoft,
    borderColor: colors.accent,
  },
  locked: {
    backgroundColor: '#E7E4EE',
    borderColor: '#CFCBDA',
  },
  faded: {
    opacity: 0.25,
  },
  lock: {
    position: 'absolute',
    right: -4,
    bottom: -4,
  },
  lockIcon: {
    fontSize: 18,
    lineHeight: 22,
  },
});
