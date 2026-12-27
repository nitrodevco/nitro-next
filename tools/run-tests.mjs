/**
 * `yarn test`: every package's tests (`packages/<name>/test` and its folders; Nitro Studio's suites
 * are its own) and the tests of the tools and the patched Pixi (`tools/test`), in one `node --test`.
 * Run in a package's folder, as the package's own `yarn test` is, it keeps that package's.
 *
 * A `.test.ts` file imports what it tests, and is bundled with esbuild first, shared code split into
 * chunks. Through tsx, each test file resolved and transpiled the workspace packages from source, so a
 * file of a few tests took 2 to 8 seconds; bundled, a fifth of a second. A `.test.mjs` file loads its
 * sources itself, most through `load-source.mjs`, and runs as it is.
 *
 * A bundle runs from `node_modules/.cache/nitro-tests`, not beside its source, so the repository's
 * own `import.meta.url`, `.dirname` and `.filename` are written in as the source file's: a module
 * that reads a file beside itself still finds it. esbuild, which a test runs, and native packages
 * stay external. Stack traces map to the sources. Vite's `import.meta.env` is empty, so `DEV` is off.
 *
 *   node tools/run-tests.mjs [filter...] [--test-<option>...]
 *
 * A filter keeps the test files whose path from the repository root contains it (`nitro-react`,
 * `test/wired`, `secondaryRooms`, `tools/test`); an option starting `--test` goes to `node --test`
 * (`--test-name-pattern=camera`).
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import { build } from 'esbuild';

const ROOT = path.dirname(import.meta.dirname);
const CACHE = path.join(ROOT, 'node_modules/.cache/nitro-tests');
// Its own repository, with its own runner (`node test/unit.ts` in its folder).
const SKIPPED_PACKAGES = new Set([ 'nitro-studio' ]);
// Native code, or a package a test runs as a tool rather than imports as code under test.
const EXTERNAL = [ 'esbuild', '@napi-rs/canvas' ];

const args = process.argv.slice(2);
const filters = args.filter(arg => !arg.startsWith('--'));
const testOptions = args.filter(arg => arg.startsWith('--test'));
const unknown = args.filter(arg => arg.startsWith('--') && !arg.startsWith('--test'));

if (unknown.length) {
    console.error(`Unknown option ${unknown.join(', ')}: only --test-* options are passed to node --test.`);
    process.exit(1);
}

const relative = file => path.relative(ROOT, file).split(path.sep).join('/');
const [ , here ] = relative(process.cwd()).match(/^packages\/([^/]+)/) ?? [];
const wanted = file => !filters.length || filters.some(filter => relative(file).includes(filter));

const packages = readdirSync(path.join(ROOT, 'packages'), { withFileTypes: true })
    .filter(entry => entry.isDirectory() && !SKIPPED_PACKAGES.has(entry.name) && (!here || (entry.name === here)))
    .map(entry => entry.name);
const tests = [ ...packages.map(name => `packages/${name}/test`), ...(here ? [] : [ 'tools/test' ]) ]
    .map(dir => path.join(ROOT, dir))
    .filter(dir => existsSync(dir))
    .flatMap(dir => readdirSync(dir, { recursive: true }).sort().map(name => path.join(dir, name)))
    .filter(wanted);
const bundledTests = tests.filter(file => file.endsWith('.test.ts')).map(file => ({ in: file, out: relative(file).replace(/\.ts$/, '') }));
const plainTests = tests.filter(file => file.endsWith('.test.mjs'));

if (!bundledTests.length && !plainTests.length) {
    console.error(`No test file${filters.length ? ` matches ${filters.join(', ')}` : ''}${here ? ` in packages/${here}` : ''}.`);
    process.exit(1);
}

/** The repository's own `import.meta` location, written into each module as its source file's. */
const pinImportMeta = {
    name: 'pin-import-meta',
    setup(context) {
        context.onLoad({ filter: /\.[cm]?[jt]sx?$/ }, ({ path: file }) => {
            if (file.split(path.sep).includes('node_modules')) return undefined;

            const source = readFileSync(file, 'utf8');

            if (!source.includes('import.meta.')) return undefined;

            return {
                contents: source
                    .replaceAll('import.meta.url', JSON.stringify(pathToFileURL(file).href))
                    .replaceAll('import.meta.dirname', JSON.stringify(path.dirname(file)))
                    .replaceAll('import.meta.filename', JSON.stringify(file)),
                loader: path.extname(file).slice(1).replace(/^[cm]/, ''),
                resolveDir: path.dirname(file),
            };
        });
    },
};

mkdirSync(CACHE, { recursive: true });

// A folder of its own, so two runs at once do not replace each other's bundles.
const outdir = mkdtempSync(path.join(CACHE, 'run-'));

try {
    if (bundledTests.length) {
        await build({
            entryPoints: bundledTests,
            outdir,
            bundle: true,
            splitting: true,
            format: 'esm',
            platform: 'node',
            target: 'node22',
            sourcemap: 'inline',
            outExtension: { '.js': '.mjs' },
            chunkNames: '_chunks/[name]-[hash]',
            external: EXTERNAL,
            define: { 'import.meta.env': '{}' },
            // The CommonJS packages bundled in (React) still `require` Node's own modules.
            banner: { js: 'import { createRequire as __createRequire } from \'node:module\'; const require = __createRequire(import.meta.url);' },
            plugins: [ pinImportMeta ],
            logLevel: 'warning',
        });
    }

    const files = [
        ...bundledTests.map(entry => path.join(outdir, `${entry.out}.mjs`)),
        ...plainTests,
    ];
    const run = spawnSync(process.execPath, [ '--enable-source-maps', '--test', ...testOptions, ...files ], { cwd: ROOT, stdio: 'inherit' });

    process.exitCode = run.status ?? 1;
} finally {
    rmSync(outdir, { recursive: true, force: true });
}
