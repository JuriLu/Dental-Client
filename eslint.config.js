// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'coverage/*'],
  },
  {
    // TypeScript rules from docs/INSTRUCTIONS.md §4 (React function components are exempt from the class rules by nature).
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      // §4.1 Types everywhere
      '@typescript-eslint/explicit-function-return-type': [
        'error',
        {
          // Callbacks passed inline (onPress={() => …}, arr.map(x => …)) are typed by their context.
          allowExpressions: true,
          allowTypedFunctionExpressions: true,
          allowHigherOrderFunctions: true,
          allowDirectConstAssertionInArrowFunctions: true,
        },
      ],
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
      ],
      // §4.4 No console.log left in committed code (warn/error are allowed for real problems).
      'no-console': ['error', { allow: ['warn', 'error'] }],

      // §4.2 Classes: explicit access modifiers and member order
      '@typescript-eslint/explicit-member-accessibility': ['error', { accessibility: 'explicit' }],
      '@typescript-eslint/member-ordering': [
        'error',
        {
          default: [
            'public-static-field',
            'protected-static-field',
            'private-static-field',
            'public-static-method',
            'protected-static-method',
            'private-static-method',
            ['public-instance-field', 'public-abstract-field'],
            ['protected-instance-field', 'protected-abstract-field'],
            'private-instance-field',
            'constructor',
            // Accessors sit with the methods of their visibility, before the ordinary methods.
            ['public-instance-get', 'public-instance-set'],
            ['public-instance-method', 'public-abstract-method'],
            ['protected-instance-get', 'protected-instance-set'],
            ['protected-instance-method', 'protected-abstract-method'],
            ['private-instance-get', 'private-instance-set'],
            'private-instance-method',
          ],
        },
      ],
    },
  },
]);
