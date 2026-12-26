/** How big a pet's face is in a chat bubble: its own size, unless the bubble would leave only the animal's legs. */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { chatPetFaceScale } from '../src/chat/ChatConstants';

// The faces as drawn, by pet type. Fitting every one whole shrank 26 of the 33 types, a lion's to three quarters.
void test('a face keeps its size, in a bubble a little too small for it too', () => {
    for (const [ name, width, height ] of [
        [ 'dog', 22, 18 ],
        [ 'terrier', 22, 25 ],
        [ 'pig', 27, 27 ],
        [ 'lion', 33, 31 ],
        [ 'rhino', 31, 32 ],
        [ 'turtle', 35, 22 ],
        [ 'chick', 28, 31 ],
        [ 'rabbit', 23, 35 ],
        [ 'horse', 34, 44 ],
    ] as const) assert.equal(chatPetFaceScale(width, height), 1, name);
});

// A bubble keeps the bottom rows of a face too tall for it: a cow was its legs.
void test('a whole animal is reduced until all of it shows', () => {
    for (const [ name, width, height ] of [ [ 'dragon', 32, 48 ], [ 'monkey', 30, 61 ], [ 'cow', 75, 68 ], [ 'velociraptor', 69, 88 ] ] as const) {
        const scale = chatPetFaceScale(width, height);

        assert.ok(scale < 1, name);
        assert.ok(Math.ceil(height * scale) <= 24, name);
        assert.ok(Math.round(width * scale) <= 26, name);
    }
});
