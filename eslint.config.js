// Revisión estática: sobre todo, variables sin definir (no-undef) e importaciones sin usar.
import js from '@eslint/js';
import globals from 'globals';

export default [
  js.configs.recommended,
  {
    files: ['public/js/**/*.js'],
    languageOptions: {ecmaVersion: 2024, sourceType: 'module', globals: {...globals.browser}},
    rules: {
      'no-unused-vars': ['warn', {args: 'none', varsIgnorePattern: '^_', caughtErrors: 'none'}],
      'no-empty': ['error', {allowEmptyCatch: true}]
    }
  },
  {
    files: ['tests/**/*.mjs', 'eslint.config.js'],
    languageOptions: {ecmaVersion: 2024, sourceType: 'module', globals: {...globals.node}}
  }
];
