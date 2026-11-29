// Learn more: https://docs.expo.dev/guides/customizing-metro
const { getDefaultConfig } = require("expo/metro-config");
const path = require("path");

const config = getDefaultConfig(__dirname);
// The translation files are shared with the web app and live in /i18n at the repo root.
config.watchFolders = [...(config.watchFolders ?? []), path.resolve(__dirname, "../i18n")];

module.exports = config;
