/**
 * `yarn lint`: ESLint over the repository as `eslint .` would lint it, one process per package (with
 * `tools/` and the rest of the repository as two more), several at a time.
 *
 * Typed linting builds a TypeScript program for every tsconfig a linted file belongs to, and that and the
 * rules on top are most of lint's time. One `eslint .` builds every program and runs every rule in one
 * process (two minutes). ESLint's own `--concurrency` hands each thread files of every package, so each
 * thread builds every program: four threads halved the time and took 16.8 GB. A process per package
 * builds only the programs its package's files need. nitro-react and Nitro Studio take far longer than
 * the rest, so each runs as two processes: both build the package's program, and each runs the rules on
 * half of it.
 *
 *   node tools/lint.mjs [path...] [--jobs=<n>] [eslint option...]
 *
 * Paths are linted by the process of the package they are in (`packages/<name>/...`, `tools/...`, or the
 * rest); none lints the whole repository. `--jobs` caps how many processes run at once (default: one per
 * 5 GB of memory, at most one per core). The other options go to every eslint: `--fix`, `--format` (one
 * report per process), `--max-warnings` (a limit for each process). With `--cache`, each process keeps a
 * cache file of its own in `--cache-location`, a folder (default `node_modules/.cache/eslint`). An
 * option's value follows it, or is given as `--option=value`. It exits as the worst of its processes.
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { availableParallelism, totalmem } from 'node:os';
import path from 'node:path';

const ROOT = path.dirname(import.meta.dirname);
const ESLINT = path.join(ROOT, 'node_modules/eslint/bin/eslint.js');
// The packages' lint is a type-aware one: nitro-react's program alone peaks at 3.6 GB.
const NODE_OPTIONS = [ '--max-old-space-size=8192' ];
const GB = 2 ** 30;
const MEMORY_PER_JOB = 5 * GB;

/**
 * The packages linted as two processes: the folders named, and the rest of the package. Each part builds
 * the package's whole program again (about 2.8 GB for nitro-react), so only those that would otherwise
 * be the run's critical path are split. A folder named here that is gone fails the lint.
 */
const SPLITS = new Map([
    [ 'nitro-react', [ 'src/views', 'src/wired' ] ],
    [ 'nitro-studio', [ 'src' ] ],
]);

// ESLint's options that take the next argument as their value, and the short names of two of them.
const VALUE_OPTIONS = new Set([
    '--config',
    '--ext',
    '--global',
    '--parser',
    '--parser-options',
    '--plugin',
    '--rule',
    '--fix-type',
    '--ignore-pattern',
    '--max-warnings',
    '--format',
    '--report-unused-disable-directives-severity',
    '--report-unused-inline-configs',
    '--cache-location',
    '--cache-strategy',
    '--flag',
    '--jobs',
]);
const LONG_NAMES = new Map([ [ '-c', '--config' ], [ '-f', '--format' ] ]);
// Options one run of several processes cannot take: one file or stream for all, or ESLint's own threads.
const REFUSED = new Map([
    [ '-o', 'each process writes its own report: redirect the output instead' ],
    [ '--output-file', 'each process writes its own report: redirect the output instead' ],
    [ '--stdin', 'lint stdin with eslint itself' ],
    [ '--stdin-filename', 'lint stdin with eslint itself' ],
    [ '--concurrency', 'the processes are the concurrency: use --jobs' ],
    [ '--cache-file', 'use --cache-location, a folder' ],
    [ '--suppress-all', 'the suppressions file is shared: run eslint itself' ],
    [ '--suppress-rule', 'the suppressions file is shared: run eslint itself' ],
    [ '--prune-suppressions', 'the suppressions file is shared: run eslint itself' ],
    [ '--print-config', 'run eslint itself' ],
    [ '--inspect-config', 'run eslint itself' ],
    [ '--init', 'run eslint itself' ],
    [ '--mcp', 'run eslint itself' ],
    [ '-h', 'see the top of tools/lint.mjs, or run eslint itself' ],
    [ '--help', 'see the top of tools/lint.mjs, or run eslint itself' ],
    [ '-v', 'run eslint itself' ],
    [ '--version', 'run eslint itself' ],
    [ '--env-info', 'run eslint itself' ],
]);

const fail = (message) => {
    console.error(`lint: ${message}`);
    process.exit(2);
};

const paths = [];
const options = [];
let jobs = Math.max(1, Math.min(availableParallelism(), Math.floor(totalmem() / MEMORY_PER_JOB)));
let cache = false;
let cacheLocation = path.join(ROOT, 'node_modules/.cache/eslint');

const args = process.argv.slice(2);

for (let i = 0; i < args.length; i++) {
    const arg = args[i];

    if (!arg.startsWith('-')) {
        paths.push(arg);

        continue;
    }

    const [ given, inline ] = arg.includes('=') ? [ arg.slice(0, arg.indexOf('=')), arg.slice(arg.indexOf('=') + 1) ] : [ arg, undefined ];
    const name = LONG_NAMES.get(given) ?? given;
    const value = (inline === undefined && VALUE_OPTIONS.has(name)) ? args[++i] : inline;

    if (REFUSED.has(name)) fail(`${name} is not supported here (${REFUSED.get(name)}).`);
    if (VALUE_OPTIONS.has(name) && value === undefined) fail(`${name} needs a value.`);

    if (name === '--jobs') {
        jobs = Number(value);

        if (!Number.isInteger(jobs) || jobs < 1) fail(`--jobs takes a whole number, not ${value}.`);
    } else if (name === '--cache') {
        cache = true;
    } else if (name === '--cache-location') {
        cacheLocation = path.resolve(value);
    } else {
        options.push(...((value === undefined) ? [ name ] : [ `${name}=${value}` ]));
    }
}

const relative = file => path.relative(ROOT, path.resolve(file)).split(path.sep).join('/');

/** The lintable files under `dir`, for the order the processes start in: the largest first. */
const countFiles = (dir) => {
    if (!existsSync(dir)) return 0;
    if (!statSync(dir).isDirectory()) return 1;

    let count = 0;

    for (const entry of readdirSync(dir, { withFileTypes: true })) {
        if (entry.isDirectory()) {
            if (![ 'node_modules', 'dist', 'build', 'coverage' ].includes(entry.name) && !entry.name.startsWith('.')) count += countFiles(path.join(dir, entry.name));
        } else if (/\.[cm]?[jt]sx?$/.test(entry.name) && !entry.name.endsWith('.d.ts')) {
            count++;
        }
    }

    return count;
};

/** Every process of a whole-repository run: `eslint .` cut along its packages. */
const repositoryParts = () => {
    const packages = readdirSync(path.join(ROOT, 'packages'), { withFileTypes: true })
        .filter(entry => entry.isDirectory())
        .map(entry => entry.name);
    const parts = packages.flatMap((name) => {
        const dir = `packages/${name}`;
        const split = SPLITS.get(name);

        if (!split) return [ { name, paths: [ dir ], ignores: [], optional: true } ];

        return [
            { name: `${name} (${split.join(', ')})`, paths: split.map(folder => `${dir}/${folder}`), ignores: [], optional: false },
            { name, paths: [ dir ], ignores: split.map(folder => `${dir}/${folder}/**`), optional: true },
        ];
    });

    return [
        ...parts,
        { name: 'tools', paths: [ 'tools' ], ignores: [], optional: true },
        // Whatever is left: nothing lintable today, but `eslint .` would lint a file added there. Last:
        // counting its files would walk the Habbo reference under `scripts/`.
        { name: 'repository root', paths: [ '.' ], ignores: [ 'packages/**', 'tools/**' ], optional: true, weight: 0 },
    ];
};

/** The paths given, each linted by the process of the package it is in. */
const partsOfPaths = () => {
    const byPart = new Map();

    for (const given of paths) {
        const file = relative(given);

        if (file === '' || file === '.' || file === 'packages') fail(`${given} is the whole repository or every package: run without paths.`);

        const [ top, name ] = file.split('/');
        const part = (top === 'packages' && name) ? name : (top === 'tools') ? 'tools' : 'repository root';

        byPart.set(part, [ ...(byPart.get(part) ?? []), given ]);
    }

    return [ ...byPart ].map(([ name, files ]) => ({ name, paths: files, ignores: [], optional: false }));
};

const parts = (paths.length ? partsOfPaths() : repositoryParts())
    .map(part => ({ ...part, weight: part.weight ?? part.paths.reduce((sum, p) => sum + countFiles(path.resolve(ROOT, p)), 0) }))
    .sort((a, b) => b.weight - a.weight);

if (cache) mkdirSync(cacheLocation, { recursive: true });

const slug = name => name.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase();

const runPart = part => new Promise((resolve) => {
    const started = performance.now();
    const child = spawn(process.execPath, [
        ...NODE_OPTIONS,
        ESLINT,
        ...part.paths,
        ...part.ignores.flatMap(pattern => [ '--ignore-pattern', pattern ]),
        // A package with nothing to lint (a checkout without one) is not an error; a path given is.
        ...(part.optional ? [ '--no-error-on-unmatched-pattern' ] : []),
        ...(cache ? [ '--cache', '--cache-location', path.join(cacheLocation, `${slug(part.name)}.json`) ] : []),
        ...options,
    ], { cwd: ROOT, env: { ...process.env, FORCE_COLOR: process.env.FORCE_COLOR ?? (process.stdout.isTTY ? '1' : '0') } });
    const output = [];

    child.stdout.on('data', chunk => output.push(chunk));
    child.stderr.on('data', chunk => output.push(chunk));
    child.on('close', (code) => {
        const report = Buffer.concat(output).toString();

        // Each report whole, as its process ends, so two never interleave.
        if (report.trim()) process.stdout.write(`\n${part.name}\n${report}`);

        resolve({ name: part.name, code: code ?? 2, seconds: (performance.now() - started) / 1000 });
    });
});

const started = performance.now();
const queue = [ ...parts ];
const results = [];
const running = Math.min(jobs, parts.length);

await Promise.all(Array.from({ length: running }, async () => {
    for (let part = queue.shift(); part; part = queue.shift()) results.push(await runPart(part));
}));

const seconds = (performance.now() - started) / 1000;
const failed = results.filter(result => result.code !== 0);
const timings = results
    .sort((a, b) => b.seconds - a.seconds)
    .map(result => `${result.name} ${result.seconds.toFixed(1)} s${result.code ? ' (failed)' : ''}`)
    .join(', ');

console.error(`lint: ${seconds.toFixed(1)} s, ${parts.length} ${(parts.length === 1) ? 'process' : `processes, ${running} at a time`} - ${timings}`);

process.exitCode = failed.length ? Math.max(...failed.map(result => result.code)) : 0;
