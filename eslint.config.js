// @ts-check
const eslint = require('@eslint/js');
const { defineConfig } = require('eslint/config');
const tseslint = require('typescript-eslint');
const angular = require('angular-eslint');
const { createConfig, recommended } = require('eslint-plugin-boundaries/config');

module.exports = defineConfig([
  {
    files: ['**/*.ts'],
    extends: [
      eslint.configs.recommended,
      tseslint.configs.recommended,
      tseslint.configs.stylistic,
      angular.configs.tsRecommended,
    ],
    processor: angular.processInlineTemplates,
    rules: {
      '@angular-eslint/directive-selector': [
        'error',
        {
          type: 'attribute',
          prefix: 'app',
          style: 'camelCase',
        },
      ],
      '@angular-eslint/component-selector': [
        'error',
        {
          type: 'element',
          prefix: 'app',
          style: 'kebab-case',
        },
      ],
    },
  },
  // Lets the boundaries plugin follow the @core/*, @features/* … aliases to the real files.
  { files: ['src/**/*.ts'], settings: { 'import/resolver': { typescript: true } } },
  // The layer rules from the README: imports only go down, and a feature never imports another feature.
  createConfig({
    files: ['src/**/*.ts'],
    settings: {
      ...recommended.settings,
      'boundaries/elements': [
        { type: 'env', pattern: 'src/environments' },
        { type: 'core', pattern: 'src/app/core' },
        { type: 'shared', pattern: 'src/app/shared' },
        { type: 'feature', pattern: 'src/app/features/*', capture: ['name'] },
        { type: 'page', pattern: 'src/app/pages/*' },
      ],
    },
    rules: {
      ...recommended.rules,
      'boundaries/dependencies': [
        'error',
        {
          default: 'disallow',
          policies: [
            {
              from: { element: { type: 'core' } },
              allow: { to: { element: { types: ['env', 'core'] } } },
            },
            {
              from: { element: { type: 'shared' } },
              allow: { to: { element: { types: ['env', 'core', 'shared'] } } },
            },
            {
              from: { element: { type: 'feature' } },
              allow: [
                { to: { element: { types: ['env', 'core', 'shared'] } } },
                {
                  to: {
                    element: {
                      type: 'feature',
                      captured: { name: '{{ from.element.captured.name }}' },
                    },
                  },
                },
              ],
            },
            {
              from: { element: { type: 'page' } },
              allow: { to: { element: { types: ['env', 'core', 'shared', 'feature', 'page'] } } },
            },
          ],
        },
      ],
    },
  }),
  {
    files: ['**/*.html'],
    extends: [angular.configs.templateRecommended, angular.configs.templateAccessibility],
    rules: {},
  },
]);
