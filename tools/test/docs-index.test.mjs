/** Turbo's docs index against the guides it links to (`tools/docs-index.mjs`). */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { checkDocsIndex } from '../docs-index.mjs';

const GUIDES = 'https://github.com/nitrodevco/nitro-next/blob/main/docs';
const pages = {
    'docs/asset-bundles.md': '# Asset bundles\n\n### Theme packs\n\n```sh\n# not a heading\n```\n\n## The `fonts` bundle\n\n## Rules\n\n## Rules\n',
};
const check = (...links) => checkDocsIndex(links.map(link => `    - [Page](${link})\n`).join(''), page => pages[page]);

await test('an entry whose guide and heading are here is fine, and a link elsewhere is not looked at', () => {
    const { links, problems } = check(`${GUIDES}/asset-bundles.md`, `${GUIDES}/asset-bundles.md#theme-packs`, `${GUIDES}/asset-bundles.md#the-fonts-bundle`, `${GUIDES}/asset-bundles.md#rules-1`, 'installation.md');

    assert.equal(links, 4);
    assert.deepEqual(problems, []);
});

await test('a guide or heading that is gone is reported', () => {
    assert.deepEqual(check(`${GUIDES}/design/runtime-views.md`, `${GUIDES}/asset-bundles.md#packs`, `${GUIDES}/asset-bundles.md#not-a-heading`).problems, [
        'docs/design/runtime-views.md is not here',
        'docs/asset-bundles.md has no heading #packs',
        'docs/asset-bundles.md has no heading #not-a-heading',
    ]);
});

await test('an index with no link to a guide is reported, not passed', () => {
    assert.equal(check('installation.md').problems.length, 1);
});
