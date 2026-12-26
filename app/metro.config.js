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

// Always use three.js's ES module. @react-three/fiber asks for its old CommonJS file on phones, and
// that file calls process.emitWarning when it loads, which only Node.js has: the app crashes.
const three = path.resolve(__dirname, 'node_modules/three/build/three.module.js');
const defaultResolve = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'three') return { type: 'sourceFile', filePath: three };
  return (defaultResolve ?? context.resolveRequest)(context, moduleName, platform);
};

module.exports = config;
