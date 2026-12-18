import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { playSound } from '../audio';
import Text from './Text';
import { colors, radius, spacing, touch } from '../theme';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const VARIANTS = {
  primary: { bg: colors.primary, fg: colors.textOnPrimary, border: colors.primaryDark },
  secondary: { bg: colors.surface, fg: colors.primary, border: colors.primary },
  accent: { bg: colors.accent, fg: colors.text, border: '#E0A000' },
  ghost: { bg: 'transparent', fg: colors.primary, border: 'transparent' },
};

/**
 * Big, bouncy button. Pass `href` to navigate or `onPress` for an action.
 * size="child" (default) is 64 dp tall for small fingers; size="compact" is 48 dp for parent screens.
 */
export default function Button({
  title,
  onPress,
  href,
  variant = 'primary',
  size = 'child',
  icon,
  disabled = false,
  style,
  accessibilityLabel,
}) {
  const router = useRouter();
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  const v = VARIANTS[variant] ?? VARIANTS.primary;

  const handlePress = () => {
    if (disabled) return;
    if (size === 'child') playSound('tap');
    if (onPress) onPress();
    else if (href) router.push(href);
  };

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled }}
      onPress={handlePress}
      onPressIn={() => {
        scale.set(withSpring(0.95, { damping: 15, stiffness: 400 }));
      }}
      onPressOut={() => {
        scale.set(withSpring(1, { damping: 12, stiffness: 300 }));
      }}
      style={[
        styles.base,
        {
          minHeight: size === 'compact' ? touch.min : touch.child,
          backgroundColor: v.bg,
          borderColor: v.border,
          opacity: disabled ? 0.5 : 1,
        },
        animatedStyle,
        style,
      ]}
    >
      <View style={styles.content}>
        {icon ? (
          <Text variant="button" style={styles.icon}>
            {icon}
          </Text>
        ) : null}
        <Text variant="button" style={{ color: v.fg }}>
          {title}
        </Text>
      </View>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.md,
    borderWidth: 2,
    borderBottomWidth: 5,
    paddingHorizontal: spacing.xl,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  icon: {
    fontSize: 22,
  },
});
