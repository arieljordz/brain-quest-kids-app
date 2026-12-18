import { StyleSheet, View } from 'react-native';
import Text from './Text';
import { getAvatar } from '../avatars';
import { getItem } from '../items';
import { colors, radius } from '../theme';

/**
 * A child's character: their avatar on a colored circle, wearing their items (GDD §9). Until the
 * drawn layers arrive in 4.5, items are emoji placed around the circle: the hat on top, the
 * outfit as the ring's color with its emoji at the bottom, the accessory at the bottom right and
 * the pet sitting at the bottom left. `size` is the circle's diameter; items reach a little
 * outside it.
 */
export default function Avatar({ avatarId, equipped, size = 88, selected = false, style }) {
  const avatar = getAvatar(avatarId);
  const fontSize = Math.round(size * 0.55);
  const hat = getItem(equipped?.hat);
  const outfit = getItem(equipped?.outfit);
  const accessory = getItem(equipped?.accessory);
  const pet = getItem(equipped?.pet);
  const ring = selected ? colors.primary : (outfit?.color ?? 'transparent');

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
            borderColor: ring,
            borderWidth: Math.max(3, Math.round(size * 0.06)),
          },
        ]}
      >
        <Text style={{ fontSize, lineHeight: Math.round(fontSize * 1.2) }}>{avatar.emoji}</Text>
      </View>
      {outfit ? <Worn emoji={outfit.emoji} size={size} scale={0.3} at={spots.outfit} /> : null}
      {hat ? <Worn emoji={hat.emoji} size={size} scale={0.4} at={spots.hat} /> : null}
      {accessory ? (
        <Worn emoji={accessory.emoji} size={size} scale={0.3} at={spots.accessory} />
      ) : null}
      {pet ? <Worn emoji={pet.emoji} size={size} scale={0.36} at={spots.pet} /> : null}
    </View>
  );
}

/** Where each item sits, as fractions of the circle's size (left, top of the emoji's box). */
const spots = {
  hat: { left: 0.5, top: -0.2, center: true },
  outfit: { left: 0.5, top: 0.8, center: true },
  accessory: { left: 0.78, top: 0.7 },
  pet: { left: -0.22, top: 0.66 },
};

function Worn({ emoji, size, scale, at }) {
  const fontSize = Math.max(10, Math.round(size * scale));
  const box = Math.round(fontSize * 1.25);
  return (
    <View
      pointerEvents="none"
      style={[
        styles.worn,
        {
          width: box,
          height: box,
          left: Math.round(size * at.left - (at.center ? box / 2 : 0)),
          top: Math.round(size * at.top - (at.center ? box / 2 : 0)),
        },
      ]}
    >
      <Text style={{ fontSize, lineHeight: box }}>{emoji}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  worn: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
