import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['node_modules/', '.data/', 'coverage/'] },
  js.configs.recommended,
  {
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: globals.node,
    },
    rules: {
      // Parameters starting with _ are intentionally unused (e.g. Express's `next`).
      'no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      eqeqeq: ['error', 'always'],
      'prefer-const': 'error',
    },
  },
];
