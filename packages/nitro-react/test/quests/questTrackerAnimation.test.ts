/**
 * `QuestTracker.update`'s timeline as `QuestTrackerAnimation` steps it: the slide in to the left
 * edge, the prompt pictures at once and then a nudge ten seconds later, and the completed tick with
 * the wait that ends it.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { QuestTrackerAnimation, TRACKER_FRAME_MS } from '../../src/commands/quests/questTrackerAnimation';

/** Steps `animation` until `done` holds, and answers how many updates it took. */
const stepUntil = (animation: QuestTrackerAnimation, done: () => boolean, hasPrompts = true, limit = 2000) => {
    for (let updates = 1; updates <= limit; updates++) {
        animation.update(TRACKER_FRAME_MS, hasPrompts);

        if (done()) return updates;
    }

    assert.fail(`not reached in ${limit} updates`);
};

void test('a new tracker slides in from the right and stops at the edge', () => {
    const animation = new QuestTrackerAnimation();
    const positions = [ animation.x ];

    stepUntil(animation, () => {
        positions.push(animation.x);

        return animation.x === 0;
    });

    assert.equal(positions[0], 202);
    assert.ok(positions.every((x, index) => !index || (x < positions[index - 1])), positions.join(', '));
});

void test('a quest with prompts shows its four pictures twice, then nudges after ten seconds', () => {
    const animation = new QuestTrackerAnimation();

    stepUntil(animation, () => animation.promptFrame === 'a');

    const frames = [ 'a' ];

    stepUntil(animation, () => {
        if (animation.promptFrame && (animation.promptFrame !== frames.at(-1))) frames.push(animation.promptFrame);

        return animation.promptFrame === undefined;
    });

    assert.deepEqual(frames, [ 'a', 'b', 'c', 'd', 'a', 'b', 'c', 'd' ]);

    const idleUpdates = stepUntil(animation, () => animation.x !== 0);

    assert.ok(Math.abs((idleUpdates * TRACKER_FRAME_MS) - 10000) < (3 * TRACKER_FRAME_MS), `${idleUpdates} updates`);
    assert.equal(animation.promptFrame, undefined);

    const offsets = [ animation.x ];

    for (let i = 0; i < 11; i++) {
        animation.update(TRACKER_FRAME_MS, true);
        offsets.push(animation.x);
    }

    assert.deepEqual(offsets, [ -2, -3, -2, 0, 2, 3, 2, 0, 2, 1, 0, 0 ]);
});

void test('a quest without prompts stays still and stops asking for updates', () => {
    const animation = new QuestTrackerAnimation();

    stepUntil(animation, () => !animation.isRunning, false);

    assert.equal(animation.x, 0);
    assert.equal(animation.promptFrame, undefined);
});

void test('a completed quest ticks, waits a second and then says it is over, once', () => {
    const animation = new QuestTrackerAnimation();

    stepUntil(animation, () => animation.x === 0);
    animation.onQuestCompleted();

    const ticks: number[] = [];
    let updates = 0;

    while (!animation.update(TRACKER_FRAME_MS, true)) {
        if (ticks.length < 13) ticks.push(animation.successFrame);

        assert.ok(++updates < 200);
    }

    assert.deepEqual(ticks, [ 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 4 ]);
    assert.ok(Math.abs(((updates - 13) * TRACKER_FRAME_MS) - 1000) < (2 * TRACKER_FRAME_MS), `${updates} updates`);
    assert.equal(animation.isRunning, false);

    animation.onQuest();

    assert.equal(animation.successFrame, 0);
});
