/**
 * The closed windows' libraries load after login (`loadBackgroundLibraries`): each once, one at a time,
 * and a library that does not load does not keep the ones after it from loading.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { loadModule } from './load-source.mjs';

const source = readFileSync(new URL('../packages/nitro-react/src/utils/assetBundles.ts', import.meta.url), 'utf8');

const load = (download) => {
    const { loadBackgroundLibraries } = loadModule(source, {
        '@nitrodevco/nitro-api': { GetConfigValue: () => undefined, GetTemplateBundleUrl: name => name, NitroLogger: { error: () => {} } },
        '@nitrodevco/nitro-renderer': { DownloadTemplateBundle: download, GetAssetManager: () => ({}) },
        '@nitrodevco/nitro-theme': { ASSET_OVERLAYS_KEY: 'asset.overlays', isAssetName: () => true },
        './assetOverlays': { applyAssetOverlays: async () => {}, forgetAssetOverlays: () => {} },
    });

    return loadBackgroundLibraries();
};

test('each library is loaded once, one at a time', async () => {
    const asked = [];
    let loading = 0;
    let most = 0;

    await load(async (library) => {
        asked.push(library);
        most = Math.max(most, ++loading);

        await new Promise(resolve => setImmediate(resolve));

        loading--;

        return {};
    });

    assert.deepEqual(asked, [ 'habbo-inventory-com', 'habbo-catalog-com', 'habbo-quest-engine-com', 'habbo-games-com' ]);
    assert.equal(most, 1);
});

test('a library that does not load is passed over', async () => {
    const asked = [];

    await load((library) => {
        asked.push(library);

        return Promise.resolve(undefined);
    });

    assert.equal(asked.length, 4);
});
