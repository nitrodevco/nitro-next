import { cp, rename, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname } from 'node:path';

import { build } from 'esbuild';

/**
 * Builds the imager into `dist/`, which `node dist/main.js` runs, with every package it uses in it.
 * `dist`, `data` and `package.json` are all there is to it: a hotel keeps those three of each build
 * in a folder of its own, and runs the last one while the repository here is at another commit.
 *
 * Code splitting keeps `main.ts`'s order: `startImager` and the renderer stay in a chunk of their
 * own, loaded by its dynamic import after the Node stand-ins for the browser are installed. In one
 * file, the packages they import would be imported at its top, before those stand-ins.
 */

/** Loads a compiled library for the machine it is on, so it is copied beside the bundle rather than put in it. */
const CANVAS = '@napi-rs/canvas';

// Built beside `dist` and swapped in whole: a failed build leaves the last one runnable, and the
// last build's chunks (their names carry a hash) do not pile up beside the new ones.
await rm('dist-next', { recursive: true, force: true });

await build({
    entryPoints: [ 'src/main.ts' ],
    outdir: 'dist-next',
    bundle: true,
    splitting: true,
    format: 'esm',
    platform: 'node',
    target: 'node24',
    sourcemap: true,
    logLevel: 'info',
    external: [ CANVAS ],
});

/** Copies an installed package into the build, as seen from `from`; false when it is not installed. */
const copyPackage = async (name: string, from: string): Promise<string | undefined> => {
    let manifest: string;

    try {
        manifest = createRequire(from).resolve(`${name}/package.json`);
    } catch {
        return undefined;
    }

    await cp(dirname(manifest), `dist-next/node_modules/${name}`, { recursive: true, dereference: true });

    return manifest;
};

const canvas = await copyPackage(CANVAS, import.meta.url);

if (!canvas) throw new Error(`${CANVAS} is not installed`);

// Its compiled library is a package for each kind of machine, of which the one for this is installed.
const { optionalDependencies = {} } = createRequire(canvas)(canvas) as { optionalDependencies?: Record<string, string> };
const libraries = await Promise.all(Object.keys(optionalDependencies).map(name => copyPackage(name, canvas)));

if (!libraries.some(Boolean)) throw new Error(`${CANVAS} has no library for ${process.platform} ${process.arch}`);

await rm('dist', { recursive: true, force: true });
await rename('dist-next', 'dist');
