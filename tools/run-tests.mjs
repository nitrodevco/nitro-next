/**
 * `yarn test`: every package's tests (`packages/<name>/test/*.test.ts`; Nitro Studio's suites are its own)
 * and the tools tests (`tools/*.test.mjs`), in one `node --test`.
 *
 * The package tests are bundled with esbuild first, in one pass that splits the code they share into
 * chunks. Run through tsx, each test file was a process that resolved and transpiled the workspace
 * packages from their sources - their barrels reach thousands of modules - so a file of a few tests took
 * 2 to 8 seconds; bundled, one takes a fifth of a second.
 *
 * A bundle runs from `node_modules/.cache/nitro-tests`, not beside its source, so `import.meta.url`,
 * `.dirname` and `.filename` in the repository's own code are written in as their source file's: a module
 * that reads a file beside itself (nitro-imager's badge parts, the SDK test's fixture) still finds it.
 * esbuild, which a test runs, and native packages stay external. Stack traces map to the sources.
 *
 *   node tools/run-tests.mjs [filter...] [--test-<option>...]
 *
 * A filter keeps the test files whose path from the repository root contains it (`nitro-react`,
 * `secondaryRooms`, `tools/`); an option starting `--test` goes to `node --test`
 * (`--test-name-pattern=camera`). A package's own `yarn test` still runs its tests through tsx.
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
const wanted = file => !filters.length || filters.some(filter => relative(file).includes(filter));

const testsIn = (dir, extension) => existsSync(dir)
    ? readdirSync(dir).filter(name => name.endsWith(extension)).sort().map(name => path.join(dir, name)).filter(wanted)
    : [];

const packageTests = readdirSync(path.join(ROOT, 'packages'), { withFileTypes: true })
    .filter(entry => entry.isDirectory() && !SKIPPED_PACKAGES.has(entry.name))
    .flatMap(entry => testsIn(path.join(ROOT, 'packages', entry.name, 'test'), '.test.ts')
        .map(file => ({ in: file, out: `${entry.name}/${path.basename(file, '.ts')}` })));
const toolTests = testsIn(path.join(ROOT, 'tools'), '.test.mjs');

if (!packageTests.length && !toolTests.length) {
    console.error(`No test file matches ${filters.join(', ')}.`);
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
    if (packageTests.length) {
        await build({
            entryPoints: packageTests,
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
            // The CommonJS packages bundled in (React) still `require` Node's own modules.
            banner: { js: 'import { createRequire as __createRequire } from \'node:module\'; const require = __createRequire(import.meta.url);' },
            plugins: [ pinImportMeta ],
            logLevel: 'warning',
        });
    }

    const files = [
        ...packageTests.map(entry => path.join(outdir, `${entry.out}.mjs`)),
        ...toolTests,
    ];
    const run = spawnSync(process.execPath, [ '--enable-source-maps', '--test', ...testOptions, ...files ], { cwd: ROOT, stdio: 'inherit' });

    process.exitCode = run.status ?? 1;
} finally {
    rmSync(outdir, { recursive: true, force: true });
}
