// Strict lint for TypeScript (Node and React web). Requires: eslint, @eslint/js, typescript-eslint.
import js from "@eslint/js";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["**/dist/**", "**/build/**", "**/coverage/**", "**/node_modules/**"] },
  js.configs.recommended,
  ...tseslint.configs.strict, // bans `any`, non-null `!` and other shortcuts that hide bugs
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "error", // say what the value is, or use `unknown` and check it
      "no-console": "error", // a forgotten console.log can leak tokens or personal data into logs
      eqeqeq: "error", // `==` converts types in surprising ways
    },
  },
);
