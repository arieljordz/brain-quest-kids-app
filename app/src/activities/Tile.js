import { Image, StyleSheet, View } from 'react-native';
import SymbolArt from '../art/SymbolArt';
import { symbolArt } from '../art/symbols';
import { Text } from '../components';
import { typography } from '../theme';
import { resolveAsset } from '../content';
import { isLoneSymbol } from './logic';

/**
 * Shows a content tile: text, an image from the activity's pack, or both (content/README.md).
 * `contentId` is the activity ID, used to find the pack the image belongs to. With `bigEmoji`, a
 * tile that is one lone symbol is drawn at twice the size. Clocks and shapes (🕒, 🔺, 🟦, ▬) are
 * drawn by the app instead, so they look the same on every phone (art/symbols.js).
 */
// Drawn clocks need room for their numbers.
const MIN_ART = 84;

export default function Tile({
  tile,
  contentId,
  textVariant = 'title',
  imageSize = 72,
  color,
  bigEmoji = false,
}) {
  if (!tile) return null;
  const art = tile.image ? null : symbolArt(tile.text);
  if (art) {
    return (
      <View style={styles.tile}>
        <SymbolArt art={art} size={Math.max(MIN_ART, bigEmoji ? imageSize : imageSize * 0.8)} />
      </View>
    );
  }
  const source = resolveAsset(contentId, tile.image);
  const big = bigEmoji && isLoneSymbol(tile.text) ? bigText(textVariant) : null;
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
        <Text variant={textVariant} align="center" color={color} style={big}>
          {tile.text}
        </Text>
      ) : null}
    </View>
  );
}

function bigText(variant) {
  const { fontSize } = typography[variant] ?? typography.title;
  return { fontSize: fontSize * 2, lineHeight: Math.round(fontSize * 2.4) };
}

const styles = StyleSheet.create({
  tile: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
});
