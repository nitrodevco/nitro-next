/**
 * `yarn packets:activate`: tells the hotel the client built last is published, for a host that
 * publishes some time after its build (`TURBO_BUILD_REPORT=off`). Reads the hotel and its token from
 * the environment or the repository's `.env`, and the revision from what the build kept.
 */
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { BUILT_REVISION_FILE, packetManifestSource, reportBuildFinished } from './packet-manifest.ts';

const root = resolve(import.meta.dirname, '../../..');
const envFile = resolve(root, '.env');

// What the environment already names wins over the file, as it does for the build.
if (existsSync(envFile)) process.loadEnvFile(envFile);

try {
    const source = packetManifestSource(process.env);

    if (!source) throw new Error('TURBO_MANIFEST_URL is not set: there is no hotel to tell.');

    const file = resolve(root, BUILT_REVISION_FILE);

    if (!existsSync(file)) throw new Error(`No build of a hotel's packet manifest has been made here (${BUILT_REVISION_FILE} is missing): build the client first.`);

    const { revision } = JSON.parse(readFileSync(file, 'utf8')) as { revision: string };

    await reportBuildFinished(source, revision);

    console.log(`The hotel was told the client built with ${revision} is published.`);
} catch (error) {
    console.error((error as Error).message);
    process.exitCode = 1;
}
