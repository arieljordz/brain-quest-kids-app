import { Button, Placeholder, Screen, Text } from '../../components';
import strings from '../../strings';

// A3 Log in
export default function LogIn() {
  return (
    <Screen scroll edges={['bottom']}>
      <Text variant="title">{strings.auth.logInTitle}</Text>
      <Placeholder
        id="A3"
        title="Log in"
        phase="1.3"
        note={
          "Email and password, with a friendly error that doesn't reveal whether the email exists."
        }
      />
      <Button title="Log in (placeholder)" href="/profiles" />
    </Screen>
  );
}
