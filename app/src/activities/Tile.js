import { Image, StyleSheet, View } from 'react-native';
import { Text } from '../components';
import { resolveAsset } from '../content';

/**
 * Shows a content tile: text, an image from the activity's pack, or both (content/README.md).
 * `contentId` is the activity ID, used to find the pack the image belongs to.
 */
export default function Tile({ tile, contentId, textVariant = 'title', imageSize = 72, color }) {
  if (!tile) return null;
  const source = resolveAsset(contentId, tile.image);
  return (
    <View style={styles.tile}>
      {source ? (
        <Image
          source={source}
          style={{ width: imageSize, height: imageSize }}
          resizeMode="contain"
          accessibilityIgnoresInvertColors
        />
      ) : null}
      {tile.text ? (
        <Text variant={textVariant} align="center" color={color}>
          {tile.text}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
});
