/**
 * Where the habbicon sheets are loaded from: the hotel's `habbicons.url`, else the `habbicons`
 * folder of its image library, with the release's hash after it. Never Habbo's own host.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { resolveHabbiconAssetRoot } from '../../src/utils/habbiconAssets';

const LIBRARY = { 'image.library.url': 'https://assets.example/c_images/' };

void test('with no address of their own the sheets are in the image library', () => {
    assert.equal(resolveHabbiconAssetRoot({ ...LIBRARY, 'habbicons.hash': 'abc' }), 'https://assets.example/c_images/habbicons/abc/');
    assert.equal(resolveHabbiconAssetRoot({ ...LIBRARY, 'habbicons.asset.hash': 'abc' }), 'https://assets.example/c_images/habbicons/abc/');
});

void test('the hotel\'s own address wins', () => {
    assert.equal(resolveHabbiconAssetRoot({ ...LIBRARY, 'habbicons.hash': 'abc', 'habbicons.url': 'https://own.example/icons' }), 'https://own.example/icons/abc/');
});

void test('a hotel with no library has no root', () => {
    assert.equal(resolveHabbiconAssetRoot({ 'habbicons.hash': 'abc' }), '');
});
