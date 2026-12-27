import assert from 'node:assert/strict';
import { test } from 'node:test';

import { pluginFilesBase } from '../../src/client-modules/templates/dataWindows';
import { patchFileBase } from '../../src/client-modules/templates/patchFileBase';

const PAGE = 'https://hotel.example.com/client/';

// The case: Turbo serves a plugin's patch file at /gamedata/plugins/<key>/patches/<hash>, so a picture read beside it was looked for in patches/.
void test('a file served under patches/ names ../, and its relative pictures are the plugin files', () => {
    const base = patchFileBase({ base: '../' }, '/gamedata/plugins/night/patches/0123456789abcdef', PAGE);

    assert.equal(base, 'https://hotel.example.com/gamedata/plugins/night/');
    assert.equal(new URL('styles/tab0.png', base).href, 'https://hotel.example.com/gamedata/plugins/night/styles/tab0.png');
});

void test('a file naming no base is read beside itself, as one a plugin points at itself', () => {
    assert.equal(patchFileBase({}, 'https://cdn.example.com/night/template-patches.json', PAGE), 'https://cdn.example.com/night/template-patches.json');
    assert.equal(patchFileBase({ base: '' }, '/night/patches.json', PAGE), 'https://hotel.example.com/night/patches.json');
});

void test('an absolute base is used as it is', () => {
    assert.equal(patchFileBase({ base: 'https://cdn.example.com/night/' }, '/gamedata/plugins/night/patches/0123456789abcdef', PAGE), 'https://cdn.example.com/night/');
});

// The preview reads a draft window's pictures there: from patches/ they were looked for in patches/ too.
void test('a plugin with patches and no window has its files one folder above its patch file', () => {
    const patches = JSON.stringify({ night: 'https://hotel.example.com/gamedata/plugins/night/patches/0123456789abcdef' });

    assert.equal(pluginFilesBase('night', '{}', patches), 'https://hotel.example.com/gamedata/plugins/night/');
});

void test('a plugin with a window has its files one folder above windows/', () => {
    const windows = JSON.stringify({ 'night/shop': 'https://hotel.example.com/gamedata/plugins/night/windows/shop.json?v=0123456789abcdef' });

    assert.equal(pluginFilesBase('night', windows, '{}'), 'https://hotel.example.com/gamedata/plugins/night/');
});
