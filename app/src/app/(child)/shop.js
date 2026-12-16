import { Button, Placeholder, Screen, Text } from '../../components';
import strings from '../../strings';

// G8 Shop
export default function Shop() {
  return (
    <Screen scroll edges={['bottom']}>
      <Text variant="title">{strings.child.shop}</Text>
      <Placeholder
        id="G8"
        title="Shop"
        phase="4.2"
        note={"Items by slot with prices and level locks, previewed on the child's character."}
      />
      <Button title={strings.child.wardrobe} icon="👕" href="/wardrobe" variant="secondary" />
    </Screen>
  );
}
