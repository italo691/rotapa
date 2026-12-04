const { withAndroidStyles, AndroidConfig } = require("expo/config-plugins");
module.exports = function withLightOnly(config) {
  return withAndroidStyles(config, (result) => {
    result.modResults = AndroidConfig.Styles.assignStylesValue(result.modResults, {
      add: true,
      parent: AndroidConfig.Styles.getAppThemeGroup(),
      name: "android:forceDarkAllowed",
      value: "false",
    });
    return result;
  });
};
