// Changes app.json for the map trial's test build (Phase 6.10a, the `trial` profile in eas.json):
// its own app ID and name, so it installs next to the testers' app. Every other build gets
// app.json as it is.
module.exports = ({ config }) => {
  if (process.env.EXPO_PUBLIC_MAP_TRIAL !== '1') return config;
  const id = 'com.brainquestkids.app.trial';
  return {
    ...config,
    name: 'BrainQuest Trial',
    scheme: 'brainquest-trial',
    ios: { ...config.ios, bundleIdentifier: id },
    android: { ...config.android, package: id },
  };
};
