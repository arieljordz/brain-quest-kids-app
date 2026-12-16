import { Button, Placeholder, Screen } from '../../components';
import strings from '../../strings';

// P1 Parent home
export default function ParentHome() {
  return (
    <Screen scroll edges={['bottom']}>
      <Placeholder
        id="P1"
        title="Parent home"
        phase="4.4"
        note={'Each child with a short summary, plus "Add child" and account settings.'}
      />
      <Button title="Mia's report (sample)" href="/parent/child/sample-1" size="compact" />
      <Button
        title={strings.profiles.addChild}
        href="/profiles/new"
        variant="secondary"
        size="compact"
      />
      <Button
        title={strings.parent.account}
        href="/parent/account"
        variant="ghost"
        size="compact"
      />
    </Screen>
  );
}
