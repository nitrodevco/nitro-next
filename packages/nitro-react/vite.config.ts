import babel from '@rolldown/plugin-babel';
import react from '@vitejs/plugin-react';
import { execFile, execSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { defineConfig, loadEnv, Plugin } from 'vite';

import { BUILT_REVISION_FILE, fetchPacketManifest, PacketManifestFile, packetManifestSource, reportBuildFinished, reportsWhenBuilt } from '../nitro-packets/scripts/packet-manifest';

const r = (p: string) => `${import.meta.dirname}/${p}`;

/**
 * Drops the art that is already inside a `.nitro` bundle from the built output.
 *
 * Everything under `public/assets/<component>/` is the input of
 * `scripts/build-asset-bundles.ts`, not something the client fetches: it is packed into
 * `public/assets/bundles/*.nitro` and reached through the `AssetManager` by asset name. Vite
 * copies `public/` verbatim, though, so without this the same ~1,800 files ship a second time
 * loose beside the bundles that contain them.
 *
 * The prune list is the builder's own manifest (`bundles.json`, one `absorbed` entry per file a
 * bundle took in), so a bundle definition and the files it removes can never drift apart - and
 * a hand-placed file no bundle names is left alone.
 */
const pruneBundledAssets = (): Plugin => ({
    name: 'prune-bundled-assets',
    apply: 'build',
    closeBundle() {
        const manifest = r('public/assets/bundles/bundles.json');

        if (!existsSync(manifest)) {
            this.warn('No public/assets/bundles/bundles.json - run `yarn build-asset-bundles`. The loose art has been left in the output.');

            return;
        }

        const { bundles } = JSON.parse(readFileSync(manifest, 'utf8')) as { bundles: { absorbed: string[] }[] };
        const root = r('dist/assets');
        let removed = 0;

        for (const bundle of bundles) {
            for (const absorbed of bundle.absorbed) {
                const file = path.join(root, absorbed);

                if (!existsSync(file)) continue;

                rmSync(file);
                removed++;
            }
        }

        // Bottom-up, so a folder emptied by the pass above goes with its contents. `dist/assets`
        // itself always holds the built chunks, so it is never a candidate.
        const pruneEmpty = (dir: string): boolean => {
            for (const entry of readdirSync(dir)) {
                const full = path.join(dir, entry);

                if (statSync(full).isDirectory() && pruneEmpty(full)) rmdirSync(full);
            }

            return !readdirSync(dir).length;
        };

        // The manifest itself is a build record, not a runtime file - it is read from `public/`
        // above, so the copy in the output goes too.
        const shipped = path.join(root, 'bundles/bundles.json');

        if (existsSync(shipped)) rmSync(shipped);

        pruneEmpty(root);

        this.info(`Pruned ${removed} bundled asset files from dist/assets`);
    },
});

/**
 * The skin map, `skins.json` (`tools/skin-map.mjs`): every skin of the theme, the sprites it draws with
 * their sizes, and the windows that draw it, from the template bundles `nitro-config.json` names - and beside
 * it `template-index.json`, every template window's element tree. Written into the build's output; in
 * development made the first time either is asked for and kept until the server restarts. Only the extension
 * inspector, the development build's overlay check and the admin panel's windows browser read them, so a
 * bundle host the build cannot reach only leaves them out, with a warning.
 */
const skinMap = (): Plugin => {
    const make = (out: string) => new Promise<string>((resolve, reject) => {
        execFile(process.execPath, [ r('../../tools/skin-map.mjs'), '--out', out ], (error, stdout, stderr) => (error ? reject(new Error((stderr || error.message).trim())) : resolve(stdout.trim())));
    });
    let command = 'serve';

    return {
        name: 'nitro-skin-map',
        configResolved(config) {
            command = config.command;
        },
        async closeBundle() {
            if (command !== 'build') return;

            try {
                this.info(await make(r('dist/skins.json')));
            } catch (error) {
                this.warn(`skins.json left out: ${(error as Error).message}`);
            }
        },
        configureServer(server) {
            const cache = r('node_modules/.cache/skins.json');
            let made: Promise<string> | undefined;

            // One run writes both: `template-index.json` beside `skins.json`.
            for (const file of [ 'skins.json', 'template-index.json' ]) {
                server.middlewares.use(`/${file}`, (_request, response) => {
                    made ??= make(cache);
                    made.then(() => {
                        response.setHeader('Content-Type', 'application/json');
                        response.end(readFileSync(r(`node_modules/.cache/${file}`)));
                    }, (error: Error) => {
                        made = undefined;
                        response.statusCode = 503;
                        response.end(error.message);
                    });
                });
            }
        },
    };
};

/**
 * The hotel's packet ids (Turbo's `docs/packet-ids.md`). The client is written against
 * `nitro-packets/packet-manifest.json`, the stock ids; a build whose environment names a hotel
 * (`TURBO_MANIFEST_URL`, with `TURBO_BUILD_TOKEN`) is given that hotel's manifest in the file's
 * place, so it speaks the ids the hotel rotated to and names their revision in its hello. A hotel
 * that cannot be read fails the build: a client with other ids would only be turned away.
 *
 * When the build is written it tells the hotel (`TURBO_BUILD_REPORT=off` leaves that to
 * `yarn packets:activate`, for a host that publishes later), which then warns everyone online and
 * starts speaking the new ids. The token stays in this process: only the ids reach the output.
 */
const packetManifest = (env: Record<string, string | undefined>): Plugin => {
    const file = path.resolve(r('../nitro-packets/packet-manifest.json'));
    const source = packetManifestSource(env);
    let manifest: Promise<PacketManifestFile> | undefined;
    let command = 'serve';
    let written = false;

    return {
        name: 'turbo-packet-manifest',
        enforce: 'pre',
        configResolved(config) {
            command = config.command;
        },
        async load(id) {
            if (!source || (path.resolve(id.split('?')[0]) !== file)) return undefined;

            manifest ??= fetchPacketManifest(source, JSON.parse(readFileSync(file, 'utf8')) as PacketManifestFile);

            const served = await manifest;

            this.info(`Packet ids of revision ${served.revision}, from the hotel`);

            return JSON.stringify(served);
        },
        writeBundle() {
            written = true;
        },
        closeBundle: {
            // After the plugins that finish the output: the hotel changes over on this.
            order: 'post',
            sequential: true,
            async handler() {
                if (!source || (command !== 'build') || !written) return;
                if (!manifest) throw new Error('The build never read packet-manifest.json, so it does not carry the hotel\'s packet ids.');

                const { revision } = await manifest;
                const kept = r(`../../${BUILT_REVISION_FILE}`);

                mkdirSync(path.dirname(kept), { recursive: true });
                writeFileSync(kept, JSON.stringify({ revision }));

                if (!reportsWhenBuilt(env)) {
                    this.info(`Built with revision ${revision}. Run \`yarn packets:activate\` once it is published.`);

                    return;
                }

                await reportBuildFinished(source, revision);
                this.info(`The hotel was told the client built with ${revision} is finished.`);
            },
        },
    };
};

/**
 * Dev-server speed. The workspace packages resolve to their TypeScript sources, so by default
 * the unbundled dev server sends every one of their modules to the browser individually -
 * roughly 2,400 requests before the first frame (nitro-packets alone is 1,100 files behind one
 * barrel). Two opt-in modes trade hot reload of those packages for a fast first load:
 *
 * - `yarn dev:prebundle` (`--mode prebundle`): pre-bundle `@nitrodevco/*` with the dependency
 *   optimizer, the way node_modules packages are. The app keeps full HMR; a change inside
 *   nitro-renderer / nitro-packets / nitro-api needs a restart (`--force` re-optimizes).
 * - `yarn dev:bundled` (`--mode bundled`): Vite 8's experimental full-bundle dev mode - the
 *   whole app is bundled by rolldown and served from memory, with HMR. Fastest cold load.
 *
 * Either way the React Compiler only runs on this package's sources: the others have no
 * components, and compiling them was pure transform cost on every file.
 */
const WORKSPACE_PACKAGES = [ '@nitrodevco/nitro-api', '@nitrodevco/nitro-packets', '@nitrodevco/nitro-renderer', '@nitrodevco/nitro-theme' ];

/**
 * The build's own name, as a bug report carries it: `NITRO_BUILD` when the host sets one,
 * otherwise the commit it was built from, `dev` outside a git checkout.
 */
const buildId = () => {
    if (process.env.NITRO_BUILD) return process.env.NITRO_BUILD;

    try {
        return execSync('git rev-parse --short=12 HEAD', { cwd: import.meta.dirname, stdio: [ 'ignore', 'pipe', 'ignore' ] }).toString().trim() || 'dev';
    } catch {
        return 'dev';
    }
};

/**
 * Names the build in the page itself, `<meta name="nitro-build" content="...">`, so which commit a
 * host serves can be read from its `index.html` without running the client.
 */
const buildMeta = (build: string): Plugin => ({
    name: 'nitro-build-meta',
    transformIndexHtml: () => [ { tag: 'meta', attrs: { name: 'nitro-build', content: build }, injectTo: 'head' } ],
});

export default defineConfig(({ mode, command }) => {
    const prebundleWorkspace = mode === 'prebundle';
    const bundledDev = mode === 'bundled';
    const build = buildId();
    // The repository root's `.env`, under what the host's environment names. Only the `TURBO_` keys, none of which reach the client.
    const turboEnv = loadEnv(mode, r('../..'), 'TURBO_');

    return {
    // The repository root's `.env` - where a host such as Ploi writes the site's environment.
    envDir: r('../..'),
    define: {
        __NITRO_BUILD__: JSON.stringify(build),
    },
    experimental: {
        bundledDev,
    },
    optimizeDeps: {
        include: prebundleWorkspace ? WORKSPACE_PACKAGES : [],
    },
    build: {
        target: 'baseline-widely-available',
        sourcemap: false,
        outDir: 'dist',
        emptyOutDir: true,
        rollupOptions: {
            output: {
                manualChunks: (id, meta) => {
                    // A module that something `import()`s has to keep a chunk of its own. Folding
                    // it into the chunk that imports it turns that `import()` into a self-import -
                    // a promise that only settles once the importing chunk has finished evaluating -
                    // so any top-level await on it deadlocks: the chunk never finishes, nothing
                    // downstream of it ever evaluates, and the browser reports nothing at all.
                    // The blanket `node_modules -> vendor` rule below would otherwise put both
                    // sides of such an `import()` in `vendor` - a silent black screen in the
                    // production build while dev (unbundled) is fine.
                    if (meta.getModuleInfo(id)?.dynamicImporters?.length) return;

                    if (id.includes('/packages/nitro-api/')) {
                        return 'nitro-api';
                    }
                    if (id.includes('/packages/nitro-packets/')) {
                        return 'nitro-packets';
                    }
                    if (id.includes('/packages/nitro-renderer/')) {
                        return 'nitro-renderer';
                    }
                    if (id.includes('/packages/nitro-theme/')) {
                        return 'nitro-theme';
                    }
                    if (id.includes('node_modules')) {
                        return 'vendor';
                    }
                },
            },
        },
    },
    plugins: [
        packetManifest(turboEnv),
        pruneBundledAssets(),
        skinMap(),
        buildMeta(build),
        react(),
        babel({
            plugins: ['babel-plugin-react-compiler'],
            // Replaces the plugin's default (every script file anywhere), so it has to keep
            // the script-extension part of that default - without it babel is handed CSS too.
            // The theme's components are compiled with the client's: they are the same React tree.
            include: [ /[\\/]packages[\\/]nitro-(?:react|theme)[\\/]src[\\/].*\.(?:[jt]sx?|[cm][jt]s)(?:$|\?)/ ],
            // In worker threads (up to 4): on one thread the compiler was nearly all of a build's
            // time (18 of 19 seconds; 7 in all now), and the output is the same.
            parallel: true,
            // The build writes no source maps (`build.sourcemap`), so babel need not make them.
            sourceMap: command === 'serve',
        }),
    ],
    resolve: {
        tsconfigPaths: true,
        dedupe: ['pixi.js'],
        alias: [
            { find: /^#base\/(.*)/, replacement: r('src/$1') },
            // Pre-bundling needs the packages reached as bare imports (their `exports` already
            // point at the sources); the aliases are for the plain source-served mode.
            ...(prebundleWorkspace
                ? []
                : [
                        { find: '@nitrodevco/nitro-api', replacement: r('../nitro-api/src') },
                        { find: '@nitrodevco/nitro-renderer', replacement: r('../nitro-renderer/src') },
                        { find: '@nitrodevco/nitro-packets', replacement: r('../nitro-packets/src') },
                        // The theme's entry points, as its `exports` name them - its sub-paths are not its folders.
                        { find: /^@nitrodevco\/nitro-theme\/flash-text\/(.*)$/, replacement: r('../nitro-theme/src/font/flash-text/$1') },
                        { find: /^@nitrodevco\/nitro-theme\/flash-text$/, replacement: r('../nitro-theme/src/font/flash-text/index.ts') },
                        { find: /^@nitrodevco\/nitro-theme\/utils\/(.*)$/, replacement: r('../nitro-theme/src/utils/$1') },
                        { find: /^@nitrodevco\/nitro-theme$/, replacement: r('../nitro-theme/src/index.ts') },
                    ]),
        ],
    },
    server: {
        port: 5173,
        strictPort: true,
        fs: {
            allow: [r('.'), r('..'), r('../..')],
        },
        // Transform the app's import graph while the server starts instead of on first request.
        warmup: {
            clientFiles: [ './src/index.tsx' ],
        },
    },
    };
});
