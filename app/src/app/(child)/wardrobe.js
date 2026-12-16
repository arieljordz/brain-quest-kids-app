import { Button, Placeholder, Screen, Text } from '../../components';
import strings from '../../strings';

// G9 Wardrobe
export default function Wardrobe() {
  return (
    <Screen scroll edges={['bottom']}>
      <Text variant="title">{strings.child.wardrobe}</Text>
      <Placeholder
        id="G9"
        title="Wardrobe"
        phase="4.2"
        note={'Owned items; tap to equip or unequip.'}
      />
      <Button title={strings.child.shop} icon="🛍️" href="/shop" variant="accent" />
    </Screen>
  );
}
