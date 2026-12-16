import { Text as RNText, StyleSheet } from 'react-native';
import { colors, typography } from '../theme';

/**
 * Themed text. `variant` picks a style from theme.typography.
 * <Text variant="title">Hello</Text>
 */
export default function Text({ variant = 'body', color, align, style, children, ...rest }) {
  return (
    <RNText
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

const styles = StyleSheet.create({
  base: {
    color: colors.text,
  },
});
