// End-to-end tests: the web version of the app, in Chromium at phone size (README, "End-to-end tests").
const { defineConfig, devices } = require('@playwright/test');

// Its own port, so the tests can run next to `npm run web` (8081).
const PORT = 8099;
const baseURL = `http://localhost:${PORT}`;

module.exports = defineConfig({
  testDir: './e2e',
  globalSetup: './e2e/helpers/warmUp.js',
  fullyParallel: true,
  workers: 2,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL,
    ...devices['Pixel 7'],
    contextOptions: { reducedMotion: 'reduce' }, // the app skips its long animations
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: `npx expo start --web --port ${PORT}`,
    url: baseURL,
    timeout: 120_000,
    reuseExistingServer: !process.env.CI,
    env: {
      CI: '1', // no browser window, no file watching
      // Never the real API. helpers/test.js also blocks every request that leaves the app.
      EXPO_PUBLIC_API_URL: 'http://localhost:4999/api/v1',
    },
  },
});
