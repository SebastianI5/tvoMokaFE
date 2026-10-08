// @ts-check
import eslint from '@eslint/js';
import tseslint from 'typescript-eslint';
import angular from 'angular-eslint';

/**
 * Lint configuration for the frontend.
 *
 * The project shipped without one: `ng lint` reported "Cannot find 'lint'
 * target", so nothing checked the Angular half of a boilerplate meant to be
 * handed to other developers — while the backend had a full type-checked
 * config. The component/directive selector rules matter most here, since a
 * boilerplate's conventions are copied by everyone who builds on it.
 */
export default tseslint.config(
  {
    ignores: [
      'dist/**',
      '.angular/**',
      'coverage/**',
      'openapi/**',
      // Generated from the backend's OpenAPI document by `npm run api:sync`.
      'src/app/core/api/generated/**',
    ],
  },
  {
    files: ['**/*.ts'],
    extends: [
      eslint.configs.recommended,
      ...tseslint.configs.recommended,
      ...angular.configs.tsRecommended,
    ],
    processor: angular.processInlineTemplates,
    rules: {
      // Matches the prefixes the codebase already uses rather than imposing a
      // new one: `app-` throughout, plus `platform-` for the platform area,
      // whose separation from tenant screens is worth keeping visible in the
      // markup. Renaming 25 components to satisfy a linter would be churn.
      '@angular-eslint/directive-selector': [
        'error',
        { type: 'attribute', prefix: 'app', style: 'camelCase' },
      ],
      '@angular-eslint/component-selector': [
        'error',
        { type: 'element', prefix: ['app', 'platform'], style: 'kebab-case' },
      ],
      // The codebase marks deliberately unused parameters with a leading
      // underscore, matching the backend's configuration.
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^_',
        },
      ],
    },
  },
  {
    files: ['**/*.html'],
    extends: [
      ...angular.configs.templateRecommended,
      ...angular.configs.templateAccessibility,
    ],
    rules: {
      // The rule only recognises native form elements, so a `<label>` wrapping
      // a PrimeNG control — which renders its own input — reads as unassociated
      // even though the association is correct. Naming the components used here
      // keeps the rule able to catch the real fault it exists for: a label that
      // is merely a sibling of its control, with no wrapping and no `for`.
      '@angular-eslint/template/label-has-associated-control': [
        'error',
        {
          controlComponents: [
            'p-select',
            'p-multiselect',
            'p-inputnumber',
            'p-password',
            'p-checkbox',
            'p-inputswitch',
            'p-toggleswitch',
            'p-calendar',
            'p-datepicker',
            'p-textarea',
            'p-colorpicker',
          ],
        },
      ],
    },
  },
);
