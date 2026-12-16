import { Button, Placeholder, Screen, Text } from '../../components';
import strings from '../../strings';

// A2 Sign up
export default function SignUp() {
  return (
    <Screen scroll edges={['bottom']}>
      <Text variant="title">{strings.auth.signUpTitle}</Text>
      <Placeholder
        id="A2"
        title="Sign up"
        phase="1.3"
        note={
          'Parent name, email, password, adult confirmation, consent checkbox, links to the privacy policy and terms.'
        }
      />
      <Button title="Continue (placeholder)" href="/profiles" />
    </Screen>
  );
}
