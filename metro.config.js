const fs = require('fs');
const path = require('path');
const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');

// Dev login secrets live in a git-ignored file; use it when present, else the empty committed default.
const devLoginLocal = path.resolve(__dirname, 'src/config/devLogin.local.ts');

module.exports = mergeConfig(getDefaultConfig(__dirname), {
  resolver: {
    resolveRequest: (context, moduleName, platform) => {
      if (/(^|\/)config\/devLogin$/.test(moduleName) && fs.existsSync(devLoginLocal)) {
        return { type: 'sourceFile', filePath: devLoginLocal };
      }
      return context.resolveRequest(context, moduleName, platform);
    },
  },
});
