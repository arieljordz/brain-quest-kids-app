import { Redirect } from 'expo-router';

// Entry route: the app opens straight on "Choose a world".
export default function Index() {
  return <Redirect href="/worlds" />;
}
