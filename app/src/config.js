// App configuration. Values come from EXPO_PUBLIC_* environment variables
// (set them in app/.env, see app/.env.example), which Expo inlines at build time.

// On a real phone, "localhost" is the phone itself: use your computer's LAN IP instead,
// e.g. EXPO_PUBLIC_API_URL=http://192.168.1.20:4000/api/v1
export const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

// Request timeout for API calls, in milliseconds.
export const API_TIMEOUT_MS = 15000;

// The map trial's test build (Phase 6.10a, the `trial` profile in eas.json): opens the trial screen
// from Settings and never sends play results.
export const MAP_TRIAL = process.env.EXPO_PUBLIC_MAP_TRIAL === '1';
