import { useRouter } from 'expo-router';
import { Button, Placeholder, Screen } from '../../components';
import { useSessionStore } from '../../stores/sessionStore';
import strings from '../../strings';

// P3 Account settings
export default function Account() {
  const router = useRouter();
  const clearActiveChild = useSessionStore((s) => s.clearActiveChild);

  const logOut = () => {
    // Phase 1.3: revoke the refresh token and clear SecureStore.
    clearActiveChild();
    router.dismissAll();
    router.replace('/welcome');
  };

  return (
    <Screen scroll edges={['bottom']}>
      <Placeholder
        id="P3"
        title="Account settings"
        phase="4.4 / 5.2"
        note={'Change name and password, export data, delete account, privacy policy and terms.'}
      />
      <Button title={strings.parent.logOut} onPress={logOut} variant="secondary" size="compact" />
    </Screen>
  );
}
