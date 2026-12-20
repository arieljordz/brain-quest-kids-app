import { StyleSheet, View } from 'react-native';
import Text from './Text';
import { getAvatar } from '../avatars';
import { colors, radius } from '../theme';

/**
 * The player's character: their avatar on a colored circle (GDD §9). `size` is the circle's
 * diameter; `selected` rings it, for the avatar picker in Settings. `ringColor` draws a ring around
 * the circle (not around the square it sits in), such as white to stand out on the map.
 */
export default function Avatar({ avatarId, size = 88, selected = false, ringColor, style }) {
  const avatar = getAvatar(avatarId);
  const fontSize = Math.round(size * 0.55);

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[{ width: size, height: size }, style]}
    >
      <View
        style={[
          styles.circle,
          {
            width: size,
            height: size,
            backgroundColor: avatar.bg,
            borderColor: selected ? colors.primary : (ringColor ?? 'transparent'),
            borderWidth: Math.max(3, Math.round(size * 0.06)),
          },
        ]}
      >
        <Text style={{ fontSize, lineHeight: Math.round(fontSize * 1.2) }}>{avatar.emoji}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
