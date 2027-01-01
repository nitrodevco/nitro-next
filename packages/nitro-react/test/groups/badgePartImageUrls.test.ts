/** Where the badge editor's part and mask files are (`badgePartImageUrls`). */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { badgePartImageUrls } from '../../src/context/groups/store/badgeLayerOptions';

void test('a part and its mask, whatever extension the server names them with', () => {
    assert.deepEqual(badgePartImageUrls('https://images.test/badgeparts/', 'base_1.gif', 'base_1_mask.png'), {
        image: 'https://images.test/badgeparts/badgepart_base_1.png',
        mask: 'https://images.test/badgeparts/badgepart_base_1_mask.png',
    });
});

void test('a part with no mask has none to ask for', () => {
    assert.equal(badgePartImageUrls('https://images.test/', 'base_1.gif', '').mask, undefined);
});

void test('doubled slashes in the base collapse, the protocol\'s aside', () => {
    assert.equal(badgePartImageUrls('https://images.test//c_images///badgeparts//', 'base_1.gif', '').image, 'https://images.test/c_images/badgeparts/badgepart_base_1.png');
});
