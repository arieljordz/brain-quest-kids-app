import { StyleSheet, View } from 'react-native';
import Text from './Text';
import { getAvatar } from '../avatars';
import { colors, radius } from '../theme';

/** A child's avatar on a colored circle. `size` is the circle's diameter. */
export default function Avatar({ avatarId, size = 88, selected = false, style }) {
  const avatar = getAvatar(avatarId);
  const fontSize = Math.round(size * 0.55);
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.circle,
        {
          width: size,
          height: size,
          backgroundColor: avatar.bg,
          borderColor: selected ? colors.primary : 'transparent',
        },
        style,
      ]}
    >
      <Text style={{ fontSize, lineHeight: Math.round(fontSize * 1.2) }}>{avatar.emoji}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    borderRadius: radius.pill,
    borderWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
