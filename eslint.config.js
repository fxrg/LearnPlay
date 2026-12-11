import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

const PHYSICAL_TW_REGEX =
  /(?:^|[\s"'`])(?:[a-z0-9-]+:)*(?:m[lr]-|p[lr]-|left-|right-|text-left\b|text-right\b|border-[lr](?:-|\b)|rounded-[lr](?:-|\b))/;

const logicalTailwindPlugin = {
  rules: {
    'no-physical-directions': {
      meta: {
        type: 'problem',
        docs: {
          description: 'Enforce logical Tailwind utilities (ms/me/ps/pe/start/end) for RTL/LTR support.',
        },
        messages: {
          physical: 'Use logical Tailwind utilities (ms/me/ps/pe/start/end/text-start/text-end/border-s/border-e) instead of "{{match}}".',
        },
      },
      create(context) {
        function check(node, value) {
          if (typeof value !== 'string') return;
          const m = value.match(PHYSICAL_TW_REGEX);
          if (m) {
            context.report({ node, messageId: 'physical', data: { match: m[0].trim() } });
          }
        }
        return {
          JSXAttribute(node) {
            if (node.name && node.name.name === 'className' && node.value) {
              if (node.value.type === 'Literal') {
                check(node.value, node.value.value);
              }
            }
          },
          TemplateElement(node) {
            check(node, node.value.raw);
          },
          Literal(node) {
            if (typeof node.value === 'string' && node.parent?.type === 'Property') {
              check(node, node.value);
            }
          },
        };
      },
    },
  },
};

export default tseslint.config(
  { ignores: ['dist', 'node_modules', 'dev-dist'] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2022,
      globals: globals.browser,
    },
    plugins: {
      'react-hooks': reactHooks,
      'logical-tw': logicalTailwindPlugin,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      '@typescript-eslint/no-explicit-any': 'error',
      'logical-tw/no-physical-directions': 'error',
      'no-restricted-syntax': [
        'error',
        {
          selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
          message: 'Never use dangerouslySetInnerHTML. Render slide text as plain text.',
        },
      ],
    },
  },
  {
    files: ['src/core/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: ['react', 'react-*', 'firebase', 'firebase/*'],
        },
      ],
    },
  },
);
