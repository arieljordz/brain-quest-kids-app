import { Placeholder, Screen, Text } from '../../components';
import strings from '../../strings';

// G7 Quest log
export default function Quests() {
  return (
    <Screen scroll edges={['bottom']}>
      <Text variant="title">{strings.child.quests}</Text>
      <Placeholder
        id="G7"
        title="Quest log"
        phase="3.2"
        note={'Active and completed quests with progress bars.'}
      />
    </Screen>
  );
}
