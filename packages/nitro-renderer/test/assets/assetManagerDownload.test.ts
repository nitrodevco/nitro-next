/**
 * `AssetManager.downloadAsset`: a file already downloading is fetched once and makes one texture, as
 * Flash's `AssetLibrary.loadAssetFromFile` hands back the loader already running for an address.
 * Room ads sharing an image each asked for it, and the second texture replaced the first under a
 * sprite still drawing it, which Pixi's batcher then read without a source.
 */
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';

import { Texture } from 'pixi.js';

import { AssetManager } from '../../src/assets/AssetManager';
import { TextureUtils } from '../../src/utils/TextureUtils';

const realFetch = globalThis.fetch;
const realDecode = TextureUtils.textureFromEncodedBytes.bind(TextureUtils);

afterEach(() => {
    globalThis.fetch = realFetch;
    TextureUtils.textureFromEncodedBytes = realDecode;
});

function requestUrl(input: RequestInfo | URL): string {
    if (typeof input === 'string') return input;

    return (input instanceof URL) ? input.href : input.url;
}

/** A fetch that answers only when `release` is called, counting the requests. */
function heldFetch(): { calls: string[]; release: () => void } {
    const calls: string[] = [];
    const waiting: (() => void)[] = [];

    globalThis.fetch = (input: RequestInfo | URL) => {
        calls.push(requestUrl(input));

        return new Promise<Response>(resolve => waiting.push(() => resolve(new Response(new Uint8Array([ 1, 2, 3 ]), { status: 200 }))));
    };

    const release = (): void => {
        for (const answer of waiting.splice(0)) answer();
    };

    return { calls, release };
}

void test('two requests for an image that is still downloading fetch it once and share one texture', async () => {
    const fetches = heldFetch();
    const made: Texture[] = [];

    TextureUtils.textureFromEncodedBytes = () => {
        const texture = new Texture();

        made.push(texture);

        return Promise.resolve(texture);
    };

    const manager = new AssetManager();
    const url = 'https://images.example/c_images/user-rooms-bgs/pillar.png';
    const first = manager.downloadAsset(url);
    const second = manager.downloadAsset(url);

    fetches.release();

    assert.deepEqual(await Promise.all([ first, second ]), [ true, true ]);
    assert.deepEqual(fetches.calls, [ url ]);
    assert.equal(made.length, 1);
    assert.equal(manager.getTexture(url), made[0]);
});

void test('a finished download leaves the address free to be fetched again', async () => {
    const fetches = heldFetch();

    TextureUtils.textureFromEncodedBytes = () => Promise.resolve(new Texture());

    const manager = new AssetManager();
    const url = 'https://images.example/c_images/user-rooms-bgs/vase.png';
    const first = manager.downloadAsset(url);

    fetches.release();
    assert.equal(await first, true);

    const again = manager.downloadAsset(url);

    fetches.release();
    assert.equal(await again, true);
    assert.equal(fetches.calls.length, 2);
});

void test('a failed download is shared too, and a later request tries again', async () => {
    const calls: string[] = [];

    globalThis.fetch = (input: RequestInfo | URL) => {
        calls.push(requestUrl(input));

        return Promise.resolve(new Response(null, { status: 404 }));
    };

    const manager = new AssetManager();
    const url = 'https://images.example/c_images/user-rooms-bgs/missing.png';

    assert.deepEqual(await Promise.all([ manager.downloadAsset(url), manager.downloadAsset(url) ]), [ false, false ]);
    assert.equal(calls.length, 1);
    assert.equal(await manager.downloadAsset(url), false);
    assert.equal(calls.length, 2);
});
