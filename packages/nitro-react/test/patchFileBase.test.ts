import assert from 'node:assert/strict';
import { test } from 'node:test';

import { patchFileBase } from '../src/theme/patchFileBase';

const PAGE = 'https://hotel.example.com/client/';

// The case: Turbo serves a plugin's patch file at /gamedata/plugins/<key>/patches/<hash>, so a picture read beside it was looked for in patches/.
void test('a file served under patches/ names ../assets/, and its relative pictures are the plugin files', () => {
    const base = patchFileBase({ base: '../assets/' }, '/gamedata/plugins/night/patches/0123456789abcdef', PAGE);

    assert.equal(base, 'https://hotel.example.com/gamedata/plugins/night/assets/');
    assert.equal(new URL('styles/tab0.png', base).href, 'https://hotel.example.com/gamedata/plugins/night/assets/styles/tab0.png');
});

void test('a file naming no base is read beside itself, as one a plugin points at itself', () => {
    assert.equal(patchFileBase({}, 'https://cdn.example.com/night/template-patches.json', PAGE), 'https://cdn.example.com/night/template-patches.json');
    assert.equal(patchFileBase({ base: '' }, '/night/patches.json', PAGE), 'https://hotel.example.com/night/patches.json');
});

void test('an absolute base is used as it is', () => {
    assert.equal(patchFileBase({ base: 'https://cdn.example.com/night/' }, '/gamedata/plugins/night/patches/0123456789abcdef', PAGE), 'https://cdn.example.com/night/');
});
