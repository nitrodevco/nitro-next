import js from '@eslint/js';
import stylistic from '@stylistic/eslint-plugin';
import importPlugin from 'eslint-plugin-import-x';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import simpleImportSort from 'eslint-plugin-simple-import-sort';
import unusedImports from 'eslint-plugin-unused-imports';
import globals from 'globals';
import tseslint from 'typescript-eslint';

/**
 * One root config for every workspace: flat config walks up from the working directory, so linting
 * anything under `packages/` finds this file and the packages cannot drift apart.
 *
 * It also replaces Prettier as the formatter for .js/.jsx/.ts/.tsx (see the root .prettierignore;
 * Prettier still formats JSON/CSS/MD). Prettier strips the spaces inside array literals and puts
 * multi-prop JSX back on one line when it fits, with no option against either. `@stylistic`'s
 * `customize()` covers what prettier.config.js set, with explicit overrides after it for what its
 * defaults do not force.
 */
const stylisticConfig = stylistic.configs.customize({
    indent: 4,
    quotes: 'single',
    semi: true,
    jsx: true,
    arrowParens: false,
    braceStyle: '1tbs',
    blockSpacing: true,
    quoteProps: 'as-needed',
    commaDangle: 'always-multiline',
});

/** @type {import('eslint').Linter.Config[]} */
const config = [
    {
        ignores: [
            '**/node_modules/**',
            '**/dist/**',
            '**/build/**',
            '**/.turbo/**',
            '**/.vite/**',
            '**/coverage/**',
            '**/*.d.ts',
            '**/eslint.config.js',
            '**/postcss.config.js',
            '**/vite.config.*',
            // Git-ignored and local (docs/development.md): Habbo's reference client, whose thousands
            // of generated files would run lint out of memory, the drift checks, and generated
            // captures and notes.
            'scripts/**',
            'tmp/**',
            // Claude Code's session worktrees: whole copies of this repository.
            '.claude/**',
            // Nitro Studio's converter keeps its own (non-strict) tsconfig and style, which lint's
            // autofix would break.
            'packages/nitro-studio/converter/**',
            // Standalone Node build tools. They need `.ts`-extension imports for plain `node`, which
            // the app's tsc project disallows, so no tsconfig covers them for the type-aware rules.
            'packages/*/scripts/**',
            // Client module examples: plain JavaScript served as written, outside every tsconfig, so
            // the type-aware rules cannot run on them.
            'docs/examples/**',
        ],
    },
    js.configs.recommended,
    ...tseslint.configs.recommendedTypeChecked,
    stylisticConfig,
    {
        plugins: {
            import: importPlugin,
            'simple-import-sort': simpleImportSort,
            'unused-imports': unusedImports,
        },
        languageOptions: {
            parserOptions: {
                projectService: true,
                allowDefaultProject: true,
                tsconfigRootDir: import.meta.dirname,
            },
            globals: {
                ...globals.browser,
                ...globals.node,
            },
        },
        rules: {
            'no-console': 'off',
            'no-debugger': 'warn',
            'no-else-return': 'warn',
            'no-lonely-if': 'warn',

            // 'error', not 'warn', so `eslint --fix` (and fixAll on save) always normalizes imports.
            'import/no-duplicates': 'error',
            'simple-import-sort/imports': 'error',
            'simple-import-sort/exports': 'error',
            'unused-imports/no-unused-imports': 'error',
            '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],

            '@typescript-eslint/no-unsafe-member-access': 'off',
            '@typescript-eslint/no-unsafe-call': 'off',
            '@typescript-eslint/no-unsafe-argument': 'off',
            '@typescript-eslint/no-unsafe-assignment': 'off',
            '@typescript-eslint/no-unsafe-return': 'off',

            // Overrides on top of `customize()`. Every bracketed list (arrays, objects, imports,
            // parameters, arguments, type lists). On one line: spaces inside [ ] and { } (on purpose
            // the opposite of Prettier) and none inside ( ) or < >. Over several lines: each item
            // and both brackets on their own lines; a list may also hug a single multi-line item,
            // `fn(() => {...})`, or end on one, `useEffect(() => {...}, [])`.
            '@stylistic/list-style': ['error', {
                empty: 'ignore',
                singleLine: { spacing: 'never' },
                multiLine: { minItems: 0 },
                overrides: {
                    '[]': { singleLine: { spacing: 'always' } },
                    '{}': { singleLine: { spacing: 'always' } },
                },
            }],
            '@stylistic/quotes': ['error', 'single', { avoidEscape: true }],
            '@stylistic/linebreak-style': ['error', 'unix'],
            // Lets `case x: doThing(); break;` stay on one line: `break;` does not count towards the
            // statement limit.
            '@stylistic/max-statements-per-line': ['error', { max: 1, ignoredNodes: ['BreakStatement'] }],
            // `customize()` only forces these breaks on a tag that is already multiline; these three
            // force them on any tag with more than one prop.
            '@stylistic/jsx-max-props-per-line': ['error', { maximum: 1 }],
            '@stylistic/jsx-first-prop-new-line': ['error', 'multiprop'],
            '@stylistic/jsx-closing-bracket-location': ['error', 'tag-aligned'],
        },
    },
    {
        // Plain JavaScript, which the packages' own tsconfigs leave out.
        files: ['packages/*/test/**/*.mjs'],
        languageOptions: {
            parserOptions: {
                projectService: false,
                project: 'tools/tsconfig.json',
            },
        },
    },
    {
        // Much legacy and ported code has assignments this rule calls dead (reused loop variables),
        // so it is off here to avoid a wave of errors.
        files: ['packages/nitro-renderer/**/*.{ts,tsx}', 'packages/nitro-imager/**/*.{ts,tsx}'],
        rules: {
            'no-useless-assignment': 'off',
        },
    },
    {
        // A message that carries nothing still implements `IIncomingPacket.parse(wrapper)`. The
        // packet tool writes that signature, and `scripts/sync-generated-packets.ts` replaces an
        // empty stub with the tool's copy, so a renamed parameter would only come back.
        files: ['packages/nitro-packets/src/incoming/**/*.ts'],
        rules: {
            '@typescript-eslint/no-unused-vars': ['warn', { args: 'none', varsIgnorePattern: '^_' }],
        },
    },
    {
        files: ['packages/nitro-react/**/*.{ts,tsx}', 'packages/nitro-theme/**/*.{ts,tsx}', 'packages/nitro-studio/src/**/*.{ts,tsx}'],
        plugins: {
            ...reactHooks.configs.flat['recommended-latest'].plugins,
            'react-refresh': reactRefresh,
        },
        settings: {
            react: { version: 'detect' },
        },
        rules: {
            ...reactHooks.configs.flat['recommended-latest'].rules,
            'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
            'react-hooks/exhaustive-deps': 'off',
            'react/react-in-jsx-scope': 'off',
        },
    },
];

export default config;
