const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, '../..');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(projectRoot);

// Expo сам настраивает monorepo; оставляем только явный alias на shared src
config.watchFolders = [...(config.watchFolders ?? []), workspaceRoot];
config.resolver.extraNodeModules = {
  ...(config.resolver.extraNodeModules ?? {}),
  '@loto/shared': path.resolve(workspaceRoot, 'packages/shared'),
};

module.exports = config;
