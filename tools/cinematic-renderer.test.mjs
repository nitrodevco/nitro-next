/**
 * What build 140's cinematic camera changed in the renderer: the canvas's temporary offset, the room's
 * controlled state, the average lift of an avatar effect, the transparency of an avatar's additions and
 * an update that leaves a moving object where it is.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

import { Point } from 'pixi.js';

import { classMembers, transpile } from './load-source.mjs';

/** Some of a class's members, the production source, without the class's constructor. */
const subject = (path, names, globals = {}, parent = '') => {
    const members = classMembers(readFileSync(new URL(`../packages/nitro-renderer/src/${path}`, import.meta.url), 'utf8'), names);

    return runInNewContext(transpile(`class Subject ${parent} { ${members.join('\n')} }; Subject;`, { format: 'script' }), globals);
};

const Canvas = subject('room/RoomSpriteCanvas.ts', [ 'setScale', 'setFlip', 'setTransform', 'displayScale', 'setTemporaryOffset', 'temporaryOffsetX', 'temporaryOffsetY' ], { Point });

const canvas = () => Object.assign(new Canvas(), { _master: {}, _display: {}, _scale: 1, _isFlipped: false, _width: 800, _height: 600, screenOffsetX: 30, screenOffsetY: -20, _temporaryOffsetX: 0, _temporaryOffsetY: 0 });

await test('a temporary offset lies over the screen offset and comes off again', () => {
    const c = canvas();

    c.setTemporaryOffset(5, -3);
    assert.deepEqual([ c.screenOffsetX, c.screenOffsetY ], [ 35, -23 ]);
    c.setTemporaryOffset(-5, 3);
    assert.deepEqual([ c.screenOffsetX, c.screenOffsetY ], [ 25, -17 ]);
    c.setTemporaryOffset(0, 0);
    assert.deepEqual([ c.screenOffsetX, c.screenOffsetY ], [ 30, -20 ]);
});

await test('a zoom or a flip under a temporary offset is the one without it, offset alike', () => {
    for (const change of [ c => c.setScale(2), c => c.setFlip(true) ]) {
        const plain = canvas();
        const shaken = canvas();

        shaken.setTemporaryOffset(7, 11);
        change(plain);
        change(shaken);
        assert.deepEqual([ shaken.screenOffsetX - 7, shaken.screenOffsetY - 11 ], [ plain.screenOffsetX, plain.screenOffsetY ]);
        assert.deepEqual([ shaken.temporaryOffsetX, shaken.temporaryOffsetY ], [ 7, 11 ]);
    }
});

await test('the room says who may walk, zoom and click while the camera is controlled, and all of it afterwards', () => {
    const Room = subject('room/Room.ts', [ '_isMoveBlocked', '_cinematicControl', 'isMoveBlocked', 'setCinematicControl', 'isCinematicCameraControlled', 'isManualZoomAllowed' ], {
        RoomEngineEvent: class {
            static CINEMATIC_CAMERA_CONTROL = 'control';

            constructor(type) {
                this.type = type;
            }
        },
    });
    const room = new Room();
    const clicks = [];
    const events = [];

    room.setClickSettings = (...args) => clicks.push(args);
    room.dispatchEvent = event => events.push(event.type);

    room.setCinematicControl(false);
    assert.equal(events.length, 0);
    assert.equal(room.isManualZoomAllowed, true);

    room.setCinematicControl(true, false, false, true, false);
    assert.deepEqual([ room.isCinematicCameraControlled, room.isMoveBlocked, room.isManualZoomAllowed ], [ true, true, false ]);
    assert.deepEqual(clicks.at(-1), [ 'cinematic.camera', false, true ]);

    room.setCinematicControl(true, true, true, true, true);
    assert.deepEqual([ room.isMoveBlocked, room.isManualZoomAllowed ], [ false, true ]);

    room.setCinematicControl(false);
    assert.deepEqual([ room.isCinematicCameraControlled, room.isMoveBlocked, room.isManualZoomAllowed ], [ false, false, true ]);
    assert.deepEqual(clicks.at(-1), [ 'cinematic.camera', false, false ]);
    assert.equal(events.length, 3);
});

await test('an effect lifts the head by the mean of its frames, and the whole avatar by its sprite', () => {
    const LayerData = { BODYPART: 'bodypart', FX: 'fx' };
    const Effect = 'fx';
    // The methods name their own class for its statics.
    const members = classMembers(readFileSync(new URL('../packages/nitro-renderer/src/avatar/animation/Animation.ts', import.meta.url), 'utf8'), [ 'AVATAR_SPRITE_ID', '_averageHeadOffsetY', '_averageAvatarOffsetY', 'getAverageOffsetY', 'averageOffsetY' ]);
    const Animation = runInNewContext(transpile(`class Animation { ${members.join('\n')} }; Animation;`, { format: 'script' }), { AvatarAnimationLayerData: LayerData, AvatarActionStateType: { Effect }, AvatarBodyPartType: { Head: 'head' } });
    const animation = Object.assign(new Animation(), {
        _frames: [ [ { type: 'bodypart', id: 'head', dy: -10 }, { type: 'fx', id: 'avatar', dy: 4 } ], [ { type: 'bodypart', id: 'head', dy: -20 } ], [], [] ],
        _overrideFrames: new Map([ [ 'sit', [ [ { type: 'bodypart', id: 'head', dy: 6 } ] ] ] ]),
        _spriteData: [ { id: 'avatar', getDirectionOffsetY: direction => direction } ],
    });

    assert.equal(animation.getAverageOffsetY({ type: Effect }, 2, false), -7.5);
    assert.equal(animation.getAverageOffsetY({ type: Effect, overridingAction: 'sit' }, 2, false), 6);
    // The sprite's mean of 1 and its offset in the direction, 2.
    assert.equal(animation.getAverageOffsetY({ type: Effect }, 2, true), -4.5);
    // A head some other action moves is not the effect's.
    assert.equal(animation.getAverageOffsetY({ type: 'wave' }, 2, false), 0);
});

await test('an addition of a half hidden avatar is drawn half as strong, frame after frame', () => {
    const Visualization = subject('room/object/visualization/avatar/AvatarVisualization.ts', [ 'restoreAdditionAlpha', 'applyAdditionAlpha' ]);
    const avatar = Object.assign(new Visualization(), { _additionAlphas: new Map([ [ 1, 255 ] ]), _wiredAlpha: 0.5 });
    const addition = { id: 1 };
    const sprite = { alpha: 255 };

    for (let frame = 0; frame < 3; frame++) {
        avatar.restoreAdditionAlpha(addition, sprite);
        assert.equal(sprite.alpha, 255);
        avatar.applyAdditionAlpha(addition, sprite);
        assert.equal(sprite.alpha, 127);
    }

    avatar._wiredAlpha = 1;
    avatar.restoreAdditionAlpha(addition, sprite);
    avatar.applyAdditionAlpha(addition, sprite);
    assert.equal(sprite.alpha, 255);
});

await test('an update that keeps the position turns the object and leaves its move alone', () => {
    class ObjectMoveUpdateMessage {
        skipPositionUpdate = true;
        location = { x: 9, y: 9, z: 0 };
        direction = { x: 90, y: 0, z: 0 };
    }

    const reached = [];
    const Logic = subject('room/object/logic/MovingObjectLogic.ts', [ 'processUpdateMessage' ], { ObjectMoveUpdateMessage, Base: class {
        processUpdateMessage(message) {
            reached.push(message);
        }
    } }, 'extends Base');
    const directions = [];
    const logic = Object.assign(new Logic(), { object: { setDirection: direction => directions.push(direction.x) }, _location: { assign: () => assert.fail('the position moved') } });

    logic.processUpdateMessage(new ObjectMoveUpdateMessage());
    assert.deepEqual(directions, [ 90 ]);
    assert.equal(reached.length, 0);
});
