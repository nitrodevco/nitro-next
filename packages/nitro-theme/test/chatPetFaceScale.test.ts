/** How big a pet's face is in a chat bubble: its own size where that fits, and whole where it does not. */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { chatPetFaceScale } from '../src/chat/ChatConstants';

// Every face was halved once, which left a dog's head 11x9.
void test('a face that fits the bubble keeps its size', () => {
    for (const [ width, height ] of [ [ 22, 18 ], [ 18, 19 ], [ 23, 18 ], [ 21, 20 ], [ 21, 24 ] ]) assert.equal(chatPetFaceScale(width, height), 1);
});

// A bubble keeps the bottom rows of a face too tall for it: a cow was its legs.
void test('a face too big for the bubble is reduced until all of it shows', () => {
    for (const [ width, height ] of [ [ 34, 44 ], [ 75, 68 ], [ 35, 22 ], [ 69, 88 ] ]) {
        const scale = chatPetFaceScale(width, height);

        assert.ok(scale < 1);
        assert.ok(Math.ceil(height * scale) <= 24, `${width}x${height}`);
        assert.ok(Math.round(width * scale) <= 26, `${width}x${height}`);
    }
});
