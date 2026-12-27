/** A room canvas's lights (`add` layers) never raise the alpha of what they are drawn on. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

import { classMembers, transpile } from './load-source.mjs';

const source = readFileSync(new URL('../packages/nitro-renderer/src/room/RoomSpriteCanvas.ts', import.meta.url), 'utf8');
const names = [ 'applyBlendMode', 'setBackgroundVisible' ];
const members = classMembers(source, names);
assert.equal(members.length, names.length);

class ExtendedSprite {
    blendMode = 'normal';
    batchAdditive = false;
    roundPixels = false;
}

const Canvas = runInNewContext(transpile(`class Subject { ${members.join('\n')} }; Subject;`, { format: 'script' }), { ExtendedSprite });

const draw = (canvas, blendMode, filters = [], roundPixels = false) => {
    const sprite = Object.assign(new ExtendedSprite(), { roundPixels });

    canvas.applyBlendMode(sprite, blendMode, filters);

    return sprite;
};

const fixture = (backgroundVisible) => {
    const canvas = Object.assign(new Canvas(), { _background: { visible: true }, _display: { children: [] } });

    canvas.setBackgroundVisible(backgroundVisible);

    return canvas;
};

const look = ({ blendMode, batchAdditive }) => ({ blendMode, batchAdditive });

await test('a light is batched with or without the canvas background', () => {
    for (const visible of [ true, false ]) assert.deepEqual(look(draw(fixture(visible), 'add')), { blendMode: 'normal', batchAdditive: true }, `background ${visible}`);
});

await test('hiding the background leaves the lights already drawn batched', () => {
    const canvas = fixture(true);
    const light = draw(canvas, 'add');

    canvas._display.children.push(light);
    canvas.setBackgroundVisible(false);

    assert.deepEqual(look(light), { blendMode: 'normal', batchAdditive: true });
});

await test('a filtered or rounded light and the other blends keep their own mode', () => {
    const canvas = fixture(false);

    assert.deepEqual(look(draw(canvas, 'add', [ {} ])), { blendMode: 'add', batchAdditive: false });
    assert.deepEqual(look(draw(canvas, 'add', [], true)), { blendMode: 'add', batchAdditive: false });
    assert.deepEqual(look(draw(canvas, 'multiply')), { blendMode: 'multiply', batchAdditive: false });
    assert.deepEqual(look(draw(canvas, 'normal')), { blendMode: 'normal', batchAdditive: false });
});
