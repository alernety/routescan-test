// @ts-check
import eslint from '@eslint/js';
import importPlugin from 'eslint-plugin-import';
import eslintPluginPrettierRecommended from 'eslint-plugin-prettier/recommended';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default [
  eslint.configs.recommended,
  {
    ignores: ['eslint.config.mjs'],
  },
  // Basic ESLint rulse
  eslint.configs.recommended,
  // Recomended rules for imports
  importPlugin.flatConfigs.recommended,
  // Add recomended TypeScript rules
  ...tseslint.configs.recommended,
  // Disable conflicts with Prettier
  eslintPluginPrettierRecommended,
  {
    files: ['{src,apps,libs,test}/**/*.ts'],
    languageOptions: {
      globals: {
        ...globals.node,
        ...globals.jest,
      },
      sourceType: 'module',
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    rules: {
      'prettier/prettier': [
        'warn',
        {
          arrowParens: 'always',
          bracketSpacing: true,
          endOfLine: 'auto',
          htmlWhitespaceSensitivity: 'css',
          insertPragma: false,
          jsxSingleQuote: false,
          printWidth: 80,
          proseWrap: 'preserve',
          quoteProps: 'as-needed',
          requirePragma: false,
          semi: true,
          singleQuote: true,
          tabWidth: 2,
          trailingComma: 'all',
          useTabs: false,
          vueIndentScriptAndStyle: false,
        },
      ],
      '@typescript-eslint/explicit-function-return-type': 'off',
      '@typescript-eslint/explicit-module-boundary-types': 'off',
      '@typescript-eslint/no-explicit-any': 'warn',
      'padding-line-between-statements': 'warn',
      curly: 'warn',
      '@typescript-eslint/no-unused-vars': 'off',
      '@typescript-eslint/naming-convention': [
        'warn',
        { selector: 'enumMember', format: ['UPPER_CASE'] },
        { selector: 'enum', format: ['PascalCase'], prefix: ['E'] },
        { selector: 'interface', format: ['PascalCase'], prefix: ['I'] },
        { selector: 'typeAlias', format: ['PascalCase'], prefix: ['T'] },
        {
          selector: 'default',
          format: ['camelCase'],
          leadingUnderscore: 'allow',
        },
        {
          selector: 'variable',
          format: ['camelCase', 'UPPER_CASE', 'PascalCase'],
          leadingUnderscore: 'allow',
        },
        { selector: 'import', format: ['camelCase', 'PascalCase'] },
        {
          selector: 'function',
          format: ['camelCase', 'PascalCase'],
          leadingUnderscore: 'allow',
        },
        { selector: 'typeLike', format: ['PascalCase'] },
      ],
      '@typescript-eslint/no-empty-object-type': [
        'warn',
        { allowInterfaces: 'always' },
      ],
      '@typescript-eslint/no-magic-numbers': [
        'warn',
        {
          ignore: [-1, 0, 1, 2, 10],
          ignoreEnums: true,
          ignoreNumericLiteralTypes: true,
          ignoreReadonlyClassProperties: true,
          ignoreTypeIndexes: true,
        },
      ],
      'no-empty': ['warn', { allowEmptyCatch: true }],
      // eslint-plugin-import
      'import/no-unresolved': 'off',
      'import/named': 'off',
      'import/default': 'warn',
      'import/namespace': 'warn',
      'import/no-namespace': 'off',
      'import/export': 'warn',
      'import/no-mutable-exports': 'warn',
      'import/extensions': 'off',
      'import/no-restricted-paths': 'warn',
      'import/no-internal-modules': 'off',
      'import/group-exports': 'off',
      'import/no-relative-parent-imports': 'warn',
      'import/no-self-import': 'warn',
      'import/no-cycle': 'off',
      'import/no-named-default': 'warn',
      'import/no-named-as-default': 'warn',
      'import/no-named-as-default-member': 'warn',
      'import/no-anonymous-default-export': 'off',
      'import/no-unused-modules': 'warn',
      'import/no-commonjs': 'warn',
      'import/no-amd': 'warn',
      'import/no-duplicates': 'warn',
      'import/first': 'warn',
      'import/max-dependencies': 'off',
      'import/no-extraneous-dependencies': 'warn',
      'import/no-absolute-path': 'warn',
      'import/no-nodejs-modules': 'off',
      'import/no-webpack-loader-syntax': 'warn',
      'import/order': [
        'warn',
        {
          'newlines-between': 'always',
          groups: [
            'builtin',
            'external',
            'internal',
            'parent',
            'sibling',
            'index',
            'object',
          ],
          alphabetize: { order: 'asc', caseInsensitive: false },
        },
      ],
      'import/newline-after-import': 'warn',
      'import/prefer-default-export': 'off',
      'import/no-default-export': 'off',
      'import/no-named-export': 'off',
      'import/no-dynamic-require': 'warn',
      'import/unambiguous': 'off',
      'import/no-unassigned-import': 'off',
      'import/no-useless-path-segments': 'warn',
      'import/dynamic-import-chunkname': 'warn',
      'import/exports-last': 'off',
      'import/no-deprecated': 'warn',
      'import/imports-first': 'warn',
    },
  },
];
