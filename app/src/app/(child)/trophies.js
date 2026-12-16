import { Placeholder, Screen, Text } from '../../components';
import strings from '../../strings';

// G10 Trophy room
export default function Trophies() {
  return (
    <Screen scroll edges={['bottom']}>
      <Text variant="title">{strings.child.trophies}</Text>
      <Placeholder
        id="G10"
        title="Trophy room"
        phase="4.3"
        note={'Unlocked badges in color, locked ones as silhouettes with a hint.'}
      />
    </Screen>
  );
}
