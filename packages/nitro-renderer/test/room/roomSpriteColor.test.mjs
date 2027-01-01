/** A room canvas's sprite colour (a dimmer keeping the furniture lights) and what it leaves alone. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

import { classMembers, readSource, transpile } from '../../../../tools/load-source.mjs';

const source = readSource('nitro-renderer/src/room/RoomSpriteCanvas.ts');
const names = [ 'setSpriteColor', 'roomColorFor' ];
const members = classMembers(source, names);
assert.equal(members.length, names.length);

const GLOW = 'wired_highlight';
const WHITE = 0xFFFFFF;
const DIMMED = 0x404080;

class ExtendedSprite {
    constructor(look) {
        Object.assign(this, { blendMode: 'normal', batchAdditive: false, tag: '', ownColor: WHITE }, look);
    }

    setColors(ownColor, roomColor) {
        this.roomColor = roomColor;
    }
}

const Canvas = runInNewContext(transpile(`class Subject { ${members.join('\n')} }; Subject;`, { format: 'script' }), { ExtendedSprite, FurnitureHighlightComposite: { SPRITE_TAG: GLOW } });

await test('the lights and the WIRED highlight glows keep their own colour', () => {
    const sprites = [
        new ExtendedSprite({}),
        new ExtendedSprite({ tag: 'badge' }),
        new ExtendedSprite({ batchAdditive: true }),
        new ExtendedSprite({ blendMode: 'screen' }),
        new ExtendedSprite({ tag: GLOW }),
    ];
    const canvas = Object.assign(new Canvas(), { _spriteColor: WHITE, _display: { children: sprites } });

    canvas.setSpriteColor(DIMMED);

    assert.deepEqual(sprites.map(sprite => sprite.roomColor), [ DIMMED, DIMMED, WHITE, WHITE, WHITE ]);
});
