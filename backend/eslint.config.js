const tsPlugin = require('@typescript-eslint/eslint-plugin');

module.exports = [
  { ignores: ['dist/**', 'coverage/**'] },
  ...tsPlugin.configs['flat/recommended'],
  {
    rules: {
      // Unused catch variables and parameters of shared signatures are fine; unused imports and locals are not
      '@typescript-eslint/no-unused-vars': ['error', { args: 'none', caughtErrors: 'none' }],
      // `declare global { namespace Express }` is how Express request types are extended
      '@typescript-eslint/no-namespace': ['error', { allowDeclarations: true }],
    },
  },
];
