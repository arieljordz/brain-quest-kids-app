import { Redirect } from 'expo-router';
import { useAuthStore } from '../stores/authStore';

// Entry route: logged-in parents go to the profile chooser, everyone else to the welcome screen.
// Renders nothing while the saved session is being read (the splash screen is still showing).
export default function Index() {
  const status = useAuthStore((s) => s.status);
  if (status === 'loading') return null;
  return <Redirect href={status === 'signedIn' ? '/profiles' : '/welcome'} />;
}
