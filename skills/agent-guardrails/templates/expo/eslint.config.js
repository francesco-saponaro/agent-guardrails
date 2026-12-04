// Strict lint for an Expo app (SDK 53+, flat config). `npx expo lint` installs eslint and eslint-config-expo.
// eslint-config-expo already registers the TypeScript plugin, so the strict rules are switched on by name here
// (adding typescript-eslint's own preset on top would register the plugin twice, which ESLint refuses).
const { defineConfig } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ["dist/*", ".expo/*", "ios/*", "android/*"],
  },
  {
    files: ["**/*.ts", "**/*.tsx"],
    rules: {
      "@typescript-eslint/no-explicit-any": "error", // say what the value is, or use `unknown` and check it
      "@typescript-eslint/no-non-null-assertion": "error", // check the value instead of claiming it exists
    },
  },
  {
    rules: {
      "no-console": ["error", { allow: ["warn", "error"] }], // no stray logs in the bundle
      eqeqeq: "error",
    },
  },
]);
