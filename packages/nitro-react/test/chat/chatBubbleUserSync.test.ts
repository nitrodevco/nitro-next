/**
 * `ChatBubbleSimulationEntity.syncToUserScreenPosition`: when the speaker's spot moves on screen
 * other than by a pan, the entity is carried along by the same amount and its next visualization
 * sync jumps rather than eases.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { Rectangle } from 'pixi.js';

import { ChatBubbleSimulationEntity } from '../../src/chat/simulation/ChatBubbleSimulationEntity';
import { IChatFlowBubble } from '../../src/chat/simulation/IChatFlowBubble';

const bubble = (scrolledUserPositionX: number) => ({
    x: 0,
    y: 0,
    bubbleWidth: 100,
    limitedHeight: 40,
    minHeight: -1,
    overlap: new Rectangle(0, -2, 0, 0),
    scrolledUserPositionX,
    moves: [] as unknown[],
    moveTo(x, y) { this.moves.push([ 'move', x, y ]); },
    setPosition(x, y) { this.moves.push([ 'warp', x, y ]); },
}) as unknown as IChatFlowBubble & { moves: unknown[]; scrolledUserPositionX: number };

void test('an unchanged speaker position leaves the entity and eases the sprite', () => {
    const visual = bubble(300);
    const entity = new ChatBubbleSimulationEntity(visual);

    entity.initializePosition(250, 100);
    entity.syncToUserScreenPosition();
    entity.applyToVisualization();

    assert.equal(entity.x, 250);
    assert.deepEqual(visual.moves, [ [ 'move', 250, 100 ] ]);
});

void test('a moved speaker position carries the entity and warps the sprite once', () => {
    const visual = bubble(300);
    const entity = new ChatBubbleSimulationEntity(visual);

    entity.initializePosition(250, 100);
    visual.scrolledUserPositionX = 340;
    entity.syncToUserScreenPosition();

    assert.equal(entity.x, 290);
    assert.equal(entity.rect.x, 290);
    assert.equal(entity.centerX, 340);

    entity.applyToVisualization();
    entity.applyToVisualization();

    assert.deepEqual(visual.moves, [ [ 'warp', 290, 100 ], [ 'move', 290, 100 ] ]);
});
