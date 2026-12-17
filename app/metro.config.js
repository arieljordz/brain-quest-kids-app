// Metro bundler config. Expo's defaults, plus the repository's content/ folder so the app can
// bundle the JSON content packs that live outside app/ (see src/content/).
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

config.watchFolders = [...(config.watchFolders ?? []), path.resolve(__dirname, '../content')];

module.exports = config;
