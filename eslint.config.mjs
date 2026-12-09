import eslint from '@eslint/js';
import tseslint from 'typescript-eslint';
import eslintPluginPrettierRecommended from 'eslint-plugin-prettier/recommended';

export default tseslint.config(
  {
    ignores: ['dist/**', 'build/**', 'node_modules/**'],
  },
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  // Optional: Use ...tseslint.configs.recommendedTypeChecked instead if you want stricter type-aware linting
  eslintPluginPrettierRecommended, // Must remain last to override formatting rules
);
