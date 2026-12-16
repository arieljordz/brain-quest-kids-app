import { Redirect } from 'expo-router';

// Entry route. Phase 1.3 sends logged-in parents straight to /profiles instead.
export default function Index() {
  return <Redirect href="/welcome" />;
}
