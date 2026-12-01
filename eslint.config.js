import js from "@eslint/js";
import tseslint from "typescript-eslint";

export default tseslint.config(
  {
    ignores: ["**/dist/", "**/node_modules/", "backend-frameworks-guia/"],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    // Scripts de Node sin TypeScript (prueba de humo).
    files: ["scripts/**/*.mjs"],
    languageOptions: {
      globals: { process: "readonly", fetch: "readonly", console: "readonly" },
    },
  },
  {
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_" },
      ],
    },
  },
);
