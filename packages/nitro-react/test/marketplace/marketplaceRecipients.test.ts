import assert from 'node:assert/strict';
import { test } from 'node:test';

import { filterMarketplaceRecipients, MARKETPLACE_RECIPIENTS_SHOWN } from '../../src/views/inventory/marketplace/marketplaceRecipients';

/** The friends by name, as `getMarketplaceRecipients` hands them over. */
const FRIENDS = [ 'Annabel', 'Arabella', 'Bel', 'Belinda', 'Isabel', 'Mabel', 'Rebel', 'Sybil', 'Zoe' ].map((name, index) => ({ id: index + 1, name }));

const names = (listed: ({ name: string } | null)[]) => listed.map(entry => entry?.name ?? 'Public offer');

void test('build 128 lists at most six friends', () => {
    assert.equal(MARKETPLACE_RECIPIENTS_SHOWN, 6);
});

void test('with an empty search the public offer leads the first six friends', () => {
    assert.deepEqual(names(filterMarketplaceRecipients(FRIENDS, '')), [ 'Public offer', 'Annabel', 'Arabella', 'Bel', 'Belinda', 'Isabel', 'Mabel' ]);
    // Blanks are no search.
    assert.deepEqual(names(filterMarketplaceRecipients(FRIENDS, '   ')), [ 'Public offer', 'Annabel', 'Arabella', 'Bel', 'Belinda', 'Isabel', 'Mabel' ]);
    assert.deepEqual(names(filterMarketplaceRecipients([], '')), [ 'Public offer' ]);
});

void test('a search lists the friends whose name holds it, in any case, without the public offer', () => {
    assert.deepEqual(names(filterMarketplaceRecipients(FRIENDS, 'BELL')), [ 'Arabella' ]);
    assert.deepEqual(names(filterMarketplaceRecipients(FRIENDS, 'zo')), [ 'Zoe' ]);
    assert.deepEqual(names(filterMarketplaceRecipients(FRIENDS, 'nobody')), []);
});

void test('the friend whose name is the search comes first, then the others by name, six at most', () => {
    // Seven names hold "bel": the exact one first, and the last by name is dropped.
    assert.deepEqual(names(filterMarketplaceRecipients(FRIENDS, ' bEl ')), [ 'Bel', 'Annabel', 'Arabella', 'Belinda', 'Isabel', 'Mabel' ]);
    assert.deepEqual(names(filterMarketplaceRecipients(FRIENDS, 'rebel')), [ 'Rebel' ]);
});

void test('an exact match beyond the first six still comes first', () => {
    const many = [ ...[ 'Xa1', 'Xa2', 'Xa3', 'Xa4', 'Xa5', 'Xa6', 'Xa7' ].map((name, index) => ({ id: index + 1, name })), { id: 99, name: 'Xa' } ];

    assert.deepEqual(names(filterMarketplaceRecipients(many, 'xa')), [ 'Xa', 'Xa1', 'Xa2', 'Xa3', 'Xa4', 'Xa5' ]);
});

void test('the friends listed are the ones handed in, so a choice is found again by identity', () => {
    const listed = filterMarketplaceRecipients(FRIENDS, 'sybil');

    assert.equal(listed[0], FRIENDS[7]);
});
