const { defineConfig } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");
const prettierConfig = require("eslint-config-prettier/flat");

module.exports = defineConfig([
  {
    ignores: [
      "node_modules/**",
      ".expo/**",
      "dist/**",
      "web-build/**",
      "android/**",
      "ios/**",
      "coverage/**",
    ],
  },
  ...expoConfig,
  {
    files: ["app.config.js", "eslint.config.js"],
    languageOptions: {
      globals: {
        module: "readonly",
        require: "readonly",
        process: "readonly",
        __dirname: "readonly",
      },
    },
  },
  {
    files: ["tests/**/*.ts"],
    rules: {
      "import/extensions": "off",
      "import/no-unresolved": "off",
    },
  },
  prettierConfig,
]);
