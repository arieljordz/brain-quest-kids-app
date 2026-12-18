import { Text as RNText, StyleSheet } from 'react-native';
import { colors, typography } from '../theme';

/**
 * Themed text. `variant` picks a style from theme.typography.
 * <Text variant="title">Hello</Text>
 * Follows the phone's text size up to 1.5× (GDD §12: within the layout's limits).
 */
export default function Text({ variant = 'body', color, align, style, children, ...rest }) {
  return (
    <RNText
      maxFontSizeMultiplier={MAX_TEXT_SCALE}
      style={[
        styles.base,
        typography[variant] ?? typography.body,
        color && { color: colors[color] ?? color },
        align && { textAlign: align },
        style,
      ]}
      {...rest}
    >
      {children}
    </RNText>
  );
}

export const MAX_TEXT_SCALE = 1.5;

const styles = StyleSheet.create({
  base: {
    color: colors.text,
  },
});
