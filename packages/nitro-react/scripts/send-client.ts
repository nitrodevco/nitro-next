/**
 * `yarn client:send`: builds the client and sends it to the hotel as a release, which its panel
 * then publishes (Turbo's `docs/client-releases.md`). The hotel and its build token are the ones a
 * build reads (`TURBO_MANIFEST_URL`, `TURBO_BUILD_TOKEN`), from the environment or the root's `.env`.
 *
 * The build is made with the stock ids, whatever hotel the environment names: the hotel writes its
 * own into it, and must not take this for the finished build of a hosted client.
 */
import JSZip from 'jszip';
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';

import { packetManifestSource, sendRelease } from '../../nitro-packets/scripts/packet-manifest.ts';

const client = resolve(import.meta.dirname, '..');
const dist = join(client, 'dist');
const envFile = resolve(client, '../../.env');

// What the environment already names wins over the file, as it does for the build.
if (existsSync(envFile)) process.loadEnvFile(envFile);

const zipped = async () => {
    const zip = new JSZip();

    for (const entry of readdirSync(dist, { recursive: true, withFileTypes: true })) {
        if (!entry.isFile()) continue;

        const file = join(entry.parentPath, entry.name);

        zip.file(relative(dist, file).split(sep).join('/'), readFileSync(file));
    }

    return zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
};

try {
    const source = packetManifestSource(process.env);

    if (!source) throw new Error('TURBO_MANIFEST_URL is not set: there is no hotel to send the client to.');

    const built = spawnSync(process.execPath, [ resolve(client, '../../node_modules/vite/bin/vite.js'), 'build' ], {
        cwd: client,
        env: { ...process.env, TURBO_MANIFEST_URL: '' },
        stdio: 'inherit',
    });

    if (built.status !== 0) throw new Error('The client did not build, so nothing was sent.');

    const archive = await zipped();

    console.log(`Sending ${(archive.length / 1024 / 1024).toFixed(1)} MB to the hotel.`);
    console.log(await sendRelease(source, archive));
} catch (error) {
    console.error((error as Error).message);
    process.exitCode = 1;
}
