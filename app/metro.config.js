// Metro bundler config. Expo's defaults, plus the repository's content/ folder so the app can
// bundle the JSON content packs and the shared game rules, which live outside app/.
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

config.watchFolders = [
  ...(config.watchFolders ?? []),
  path.resolve(__dirname, '../content'),
  path.resolve(__dirname, '../shared'),
];

module.exports = config;
