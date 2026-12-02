module.exports = function (api) {
  api.cache(true);
  // Reanimated 4 / Worklets: babel-preset-expo adds the worklets plugin automatically.
  // Do NOT list 'react-native-reanimated/plugin' here any more.
  return { presets: ['babel-preset-expo'] };
};
