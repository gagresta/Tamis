import js from '@eslint/js'
import tseslint from 'typescript-eslint'

const navigateur = { chrome: 'readonly', window: 'readonly', document: 'readonly', console: 'readonly', setTimeout: 'readonly', clearTimeout: 'readonly', getComputedStyle: 'readonly', location: 'readonly', MutationObserver: 'readonly', CSSStyleSheet: 'readonly', URL: 'readonly', Intl: 'readonly' }
const node = { process: 'readonly', Buffer: 'readonly', URL: 'readonly', console: 'readonly' }

export default tseslint.config(
  { ignores: ['extension/', 'node_modules/'] },
  js.configs.recommended,
  ...tseslint.configs.strict,
  { languageOptions: { globals: navigateur } },
  { files: ['*.mjs', 'tools/**'], languageOptions: { globals: node } },
  {
    rules: {
      // 14/12/2026 : noUncheckedIndexedAccess rend « ! » nécessaire après une vérification
      // que TypeScript ne suit pas (indice venant d'un même tableau) ; on le garde permis.
      '@typescript-eslint/no-non-null-assertion': 'off',
    },
  },
)
