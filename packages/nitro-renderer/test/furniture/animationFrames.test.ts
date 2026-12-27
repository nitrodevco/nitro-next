/** How a room animation's frames are picked, against Flash's `AnimationFrameSequenceData`. */
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';

import { AnimationData, AnimationFrameSequenceData } from '../../src';

const random = Math.random;

afterEach(() => {
    Math.random = random;
});

// Rounded instead of cut, the first frame came up half as often as the others and the last one half as often again.
void test('a random sequence picks each of its frames as often as the others', () => {
    const sequence = new AnimationFrameSequenceData(1, true);
    const picked = [ 0, 0, 0, 0, 0 ];

    AnimationData.addFrames(sequence, picked.map((_, id) => ({ id })));

    for (let i = 0; i < 1000; i++) {
        Math.random = () => i / 1000;
        picked[sequence.getFrameIndex(0)]++;
    }

    assert.deepEqual(picked, [ 200, 200, 200, 200, 200 ]);
});

// Flash compares the new y with the last frame's x (`AnimationFrameData.y`), so this pair counts as one frame held twice.
void test('a frame that repeats the last one takes its place, y compared as Flash does', () => {
    const shown = (frames: { id: number; x?: number; y?: number }[]) => {
        const sequence = new AnimationFrameSequenceData(1, false);

        AnimationData.addFrames(sequence, frames);

        return frames.map((_, index) => sequence.getFrame(index)!.getY(0));
    };

    assert.deepEqual(shown([ { id: 2, y: 1 }, { id: 2 } ]), [ 0, 0 ]);
    assert.deepEqual(shown([ { id: 2, y: 1 }, { id: 2, y: 1 } ]), [ 1, 1 ]);
    assert.deepEqual(shown([ { id: 2, y: 1 }, { id: 2, y: 3 }, { id: 2 } ]), [ 1, 0, 0 ]);
    assert.deepEqual(shown([ { id: 2, y: 1 }, { id: 3 } ]), [ 1, 0 ]);
});
