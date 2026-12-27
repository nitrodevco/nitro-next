import babel from '@rolldown/plugin-babel';
import react from '@vitejs/plugin-react';
import { execFile, execSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { defineConfig, loadEnv, Plugin } from 'vite';

import { BUILT_REVISION_FILE, fetchPacketManifest, PacketManifestFile, packetManifestSource, reportBuildFinished, reportsWhenBuilt } from '../nitro-packets/scripts/packet-manifest';
import { CLIENT_RECORD_FILE, clientRecord, HOTEL_PACKETS_MODULE, hotelFile } from './scripts/client-release';

const r = (p: string) => `${import.meta.dirname}/${p}`;

/**
 * Drops from the built output the fonts that are already inside a `.nitro` bundle, by the list
 * `scripts/build-asset-bundles.ts` writes (`bundles.json`): Vite copies `public/` as it is, so they
 * would ship twice.
 */
const pruneBundledAssets = (): Plugin => ({
    name: 'prune-bundled-assets',
    apply: 'build',
    closeBundle() {
        const manifest = r('public/assets/bundles/bundles.json');

        if (!existsSync(manifest)) {
            this.warn('No public/assets/bundles/bundles.json - run `yarn build-asset-bundles`. The loose fonts have been left in the output.');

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
        // always holds the built chunks, so it is never a candidate.
        const pruneEmpty = (dir: string): boolean => {
            for (const entry of readdirSync(dir)) {
                const full = path.join(dir, entry);

                if (statSync(full).isDirectory() && pruneEmpty(full)) rmdirSync(full);
            }

            return !readdirSync(dir).length;
        };

        // The manifest is a build record, read from `public/` above, so the copy in the output goes
        // too.
        const shipped = path.join(root, 'bundles/bundles.json');

        if (existsSync(shipped)) rmSync(shipped);

        pruneEmpty(root);

        this.info(`Pruned ${removed} bundled asset files from dist/assets`);
    },
});

/**
 * The skin map, `skins.json` (`tools/skin-map.mjs`): every skin of the theme, the sprites it draws
 * with and their sizes, and the windows that draw it, from the template bundles `nitro-config.json`
 * names. Beside it `template-index.json`, every template window's element tree.
 *
 * Written into the build's output; in development made the first time either is asked for and kept
 * until the server restarts. Only the extension inspector, the development build's overlay check
 * and the admin panel's windows browser read them, so a bundle host the build cannot reach only
 * leaves them out, with a warning.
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
 * place, so it speaks the ids the hotel rotated to and names their revision in its hello, and has
 * the public key it encrypts with when the hotel does. A hotel that cannot be read fails the build:
 * a client with other ids would only be turned away.
 *
 * The manifest is built as a file of its own (`scripts/client-release.ts`), which the page loads
 * before the client, so a hotel that publishes this build can put its own in that file's place.
 *
 * When the build is written it tells the hotel (`TURBO_BUILD_REPORT=off` leaves that to
 * `yarn packets:activate`, for a host that publishes later), which then warns everyone online and
 * starts speaking the new ids. The token stays in this process: only the manifest reaches the output.
 */
const packetManifest = (env: Record<string, string | undefined>, build: string): Plugin => {
    const file = path.resolve(r('../nitro-packets/packet-manifest.json'));
    const source = packetManifestSource(env);
    const hotelPackets = '\0nitro-hotel-packets';
    let manifest: Promise<PacketManifestFile> | undefined;
    let command = 'serve';
    let written = false;

    const read = async () => {
        const stock = JSON.parse(readFileSync(file, 'utf8')) as PacketManifestFile;

        return source ? fetchPacketManifest(source, stock) : stock;
    };

    return {
        name: 'turbo-packet-manifest',
        enforce: 'pre',
        configResolved(config) {
            command = config.command;
        },
        resolveId(id, importer) {
            return ((command === 'build') && importer && (path.resolve(path.dirname(importer), id) === file)) ? hotelPackets : undefined;
        },
        async load(id) {
            const built = id === hotelPackets;

            if (!built && (!source || (path.resolve(id.split('?')[0]) !== file))) return undefined;

            manifest ??= read();

            const served = await manifest;

            if (source) this.info(`Packet ids of revision ${served.revision}, from the hotel, ${served.encryption ? 'with its encryption key' : 'which does not encrypt'}`);

            return built ? HOTEL_PACKETS_MODULE : JSON.stringify(served);
        },
        transformIndexHtml: {
            order: 'post',
            async handler() {
                if (!manifest) return;

                // Deferred: it runs after the page's own inline scripts and before the client, a module further down.
                return [ { tag: 'script', attrs: { defer: true, src: `/${hotelFile(await manifest).fileName}` }, injectTo: 'head-prepend' } ];
            },
        },
        async generateBundle() {
            if (!manifest) throw new Error('The build never read packet-manifest.json, so it does not carry the hotel\'s packet ids.');

            this.emitFile({ type: 'asset', ...hotelFile(await manifest) });
            this.emitFile({ type: 'asset', fileName: CLIENT_RECORD_FILE, source: JSON.stringify(clientRecord(build, await manifest)) });
        },
        writeBundle() {
            written = true;
        },
        closeBundle: {
            // After the plugins that finish the output: the hotel changes over on this.
            order: 'post',
            sequential: true,
            async handler() {
                if (!source || !manifest || (command !== 'build') || !written) return;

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
 * Dev-server speed. The workspace packages resolve to their TypeScript sources, so by default the
 * unbundled dev server sends each of their modules to the browser: roughly 2,400 requests before
 * the first frame. Two opt-in modes trade hot reload of those packages for a fast first load:
 *
 * - `yarn dev:prebundle` (`--mode prebundle`): pre-bundles `@nitrodevco/*` with the dependency
 *   optimizer. The app keeps full HMR; a change inside nitro-renderer, nitro-packets or nitro-api
 *   needs a restart (`--force` re-optimizes).
 * - `yarn dev:bundled` (`--mode bundled`): Vite 8's experimental full-bundle dev mode. The whole
 *   app is bundled by rolldown and served from memory, with HMR. Fastest cold load.
 */
const WORKSPACE_PACKAGES = [ '@nitrodevco/nitro-api', '@nitrodevco/nitro-packets', '@nitrodevco/nitro-renderer', '@nitrodevco/nitro-theme' ];

/**
 * The build's name, as a bug report carries it: `NITRO_BUILD` when the host sets one, otherwise the
 * commit it was built from, `dev` outside a git checkout.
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
 * Names the build in the page itself, so which commit a host serves can be read from its
 * `index.html` without running the client.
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
    // The repository root's `.env`, where a host such as Ploi writes the site's environment.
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
                    // A module that something `import()`s keeps a chunk of its own. Folded into the
                    // chunk that imports it, the `import()` becomes a self-import, which settles
                    // only once that chunk has finished evaluating, so any top-level await on it
                    // deadlocks: a silent black screen in the production build while dev is fine.
                    // The `node_modules -> vendor` rule below would otherwise put both sides in
                    // `vendor`.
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
        packetManifest(turboEnv, build),
        pruneBundledAssets(),
        skinMap(),
        buildMeta(build),
        react(),
        babel({
            plugins: ['babel-plugin-react-compiler'],
            // Replaces the plugin's default (every script file), so it has to keep the script
            // extensions: without them babel is handed CSS too. The theme's components are compiled
            // with the client's, as they are the same React tree.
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
                        // The theme's entry points, as its `exports` name them: its sub-paths are
                        // not its folders.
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
