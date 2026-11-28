/**
 * Build 116's drag to turn (`RoomDesktop.unk_5d91aa`, the tracker `UnknownClass_e10df4`): the
 * tracker's direction maths and the tile the turn faces (`utils/avatarTurn.ts`), and the press, drag
 * and release over the real commands (`commands/room/roomAvatarTurnCommands.ts`) - who may start a
 * turn, the local preview, the turn sent on a release on the room and undone on any other end.
 *
 * Runs the real modules with the room, the store and the packet stubbed.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { loadModule } from './load-source.mjs';

const load = (path, dependencies = {}) => loadModule(readFileSync(new URL(`../packages/${path}.ts`, import.meta.url), 'utf8'), (name) => {
    assert.ok(Object.hasOwn(dependencies, name), `Unexpected dependency: ${name}`);

    return dependencies[name];
}, { Math, Number });

const { AvatarTurnTracker, avatarTurnTargetTile } = load('nitro-react/src/utils/avatarTurn');

/** A tracker pressed at (100, 100) at time 0, the avatar facing `body` degrees. */
const pressed = (body = 90, head = body) => new AvatarTurnTracker({ x: 100, y: 100 }, 0, body, head);

await test('a move within 4 px of the press turns nothing, and keeps waiting for the drag', () => {
    const tracker = pressed();

    assert.equal(tracker.move({ x: 103, y: 100 }, 1000), undefined);
    assert.equal(tracker.move({ x: 102, y: 102 }, 1000), undefined);
    assert.equal(tracker.cancelled, false);
    assert.equal(tracker.direction, undefined);
});

await test('a drag that starts within 250 ms of the press is cancelled: the room drags instead', () => {
    const tracker = pressed();

    assert.equal(tracker.move({ x: 104, y: 100 }, 249), undefined);
    assert.equal(tracker.cancelled, true);
});

await test('a drag after the hold is anchored where it starts, and turns an eighth every 50 px, clockwise to the right', () => {
    const tracker = pressed(90);

    // The anchor itself: no steps yet, the avatar's own direction (90 / 45 = 2).
    assert.equal(tracker.move({ x: 104, y: 100 }, 250), 2);
    assert.equal(tracker.move({ x: 153, y: 100 }, 300), 2, '49 px is not a step');
    assert.equal(tracker.move({ x: 154, y: 100 }, 300), 3);
    assert.equal(tracker.move({ x: 254, y: 100 }, 300), 5);
    // To the left the distance counts negative: floor(-1 / 50) is already a step back.
    assert.equal(tracker.move({ x: 103, y: 100 }, 300), 1);
    assert.equal(tracker.move({ x: 54, y: 100 }, 300), 1);
    assert.equal(tracker.move({ x: 53, y: 100 }, 300), 0);
    assert.equal(tracker.direction, 0);
    assert.equal(tracker.cancelled, false);
});

await test('the distance is the drag\'s whole length, signed by its side, and the direction wraps round', () => {
    const tracker = pressed(315);

    tracker.move({ x: 100, y: 110 }, 500);
    // Straight down from the anchor: no x, so the length counts forward.
    assert.equal(tracker.move({ x: 100, y: 160 }, 500), 0, '7 + 1 wraps to 0');
    assert.equal(tracker.move({ x: 99, y: 160 }, 500), 5, 'a pixel to the left turns the same length back: floor(-50.01 / 50) is two eighths');
    assert.equal(tracker.move({ x: 30, y: 110 }, 500), 5);
    assert.equal(tracker.bodyDegrees, 315);
    assert.equal(tracker.headDegrees, 315);
});

await test('the turn faces the tile next to the avatar in its direction: 0 north, 2 east, 4 south, 6 west', () => {
    const tiles = [ 0, 1, 2, 3, 4, 5, 6, 7 ].map(direction => avatarTurnTargetTile(5, 5, direction)).map(({ x, y }) => `${x},${y}`);

    assert.deepEqual(tiles, [ '5,4', '6,4', '6,5', '6,6', '5,6', '4,6', '4,5', '4,4' ]);
});

// The commands, over a room with one own avatar and another user.
const UNIT = 100;
const FLOOR = 10;
const OWN = 3;
const OTHER = 4;
const POSTURE = 'figure_posture';
const CAN_STAND_UP = 'figure_can_stand_up';
const HEAD = 'head_direction';

class Vector3d {
    constructor(x = 0, y = 0, z = 0) {
        this.x = x;
        this.y = y;
        this.z = z;
    }
}

class TurnToComposer {
    constructor(params) {
        this.params = params;
    }
}

const avatar = (id, type, values, direction = 90, location = { x: 4, y: 7, z: 0 }) => ({
    id,
    type,
    model: { getValue: key => values[key] },
    getDirection: () => new Vector3d(direction),
    getLocation: () => location,
});

const setup = ({ hits, spectator = false, selectedObject = undefined } = {}) => {
    let time = 0;
    const turns = [];
    const sent = [];
    const own = avatar(OWN, 'user', { [POSTURE]: 'std', [HEAD]: 135 });
    const state = { isSpectator: spectator, selectedObject, ownRoomIndex: OWN };
    const room = {
        canvas: { getRoomObjectsAt: (x, y, tolerance = 0) => (assert.equal(tolerance, 0, 'the press is tested with no tolerance'), hits ?? [ own ]) },
        getRoomObjectCategoryForType: type => ((type === 'user') ? UNIT : FLOOR),
        getRoomObject: (id, category) => ((id === OWN) && (category === UNIT) ? own : undefined),
        updateRoomObjectUserDirection: (id, direction, head) => turns.push({ id, body: direction.x, head }),
    };
    const commands = load('nitro-react/src/commands/room/roomAvatarTurnCommands', {
        '@nitrodevco/nitro-api': {
            AvatarActionStateType: { Stand: 'std', Sit: 'sit' },
            RoomObjectCategoryEnum: { Unit: UNIT },
            RoomObjectVariableEnum: { FigurePosture: POSTURE, FigureCanStandUp: CAN_STAND_UP, HeadDirection: HEAD },
            Vector3d,
        },
        '@nitrodevco/nitro-packets': { TurnToComposer },
        '#base/context/communication': {},
        '#base/context/room': { getRoom: () => room, roomStore: { getState: () => state } },
        '#base/utils': { AvatarTurnTracker, avatarTurnTargetTile, getTimer: () => time },
    });
    const turn = { tracker: undefined, turned: false };

    const send = (...packets) => sent.push(...packets.map(packet => ({ ...packet.params })));
    const at = (value) => {
        time = value;
    };

    return { commands, turn, turns, sent, send, at, own };
};

/** Pressed on the avatar at (100, 100), held, then dragged 120 px to the right: two eighths clockwise. */
const dragRight = ({ commands, turn, at }) => {
    commands.pressAvatarTurn(turn, 100, 100, false, false, false);
    at(300);

    assert.equal(commands.moveAvatarTurn(turn, 105, 100, true), true, 'the anchoring move turns (to where it stood) and goes no further');
    assert.equal(commands.moveAvatarTurn(turn, 225, 100, true), true);
};

await test('a press on the own standing avatar starts a turn; held and dragged, it turns the avatar locally, body and head, and swallows the moves', () => {
    const fixture = setup();

    dragRight(fixture);

    assert.equal(fixture.turn.turned, true);
    assert.deepEqual(fixture.turns.map(turn => ({ ...turn })), [ { id: OWN, body: 90, head: 90 }, { id: OWN, body: 180, head: 180 } ]);
    assert.equal(fixture.sent.length, 0, 'nothing is sent before the release');
});

await test('letting go on the room sends the turn towards the tile in its direction, and the next press clears the flag', () => {
    const fixture = setup();

    dragRight(fixture);
    fixture.commands.releaseAvatarTurn(fixture.send, fixture.turn);

    assert.deepEqual(fixture.sent, [ { x: 4, y: 8 } ], 'direction 4 is south of (4, 7)');
    assert.equal(fixture.turn.tracker, undefined);
    assert.equal(fixture.turns.length, 2, 'the preview stays until the server answers');
    assert.equal(fixture.turn.turned, true, 'the release\'s click is still kept from the room');

    fixture.commands.pressAvatarTurn(fixture.turn, 400, 400, false, false, false);
    assert.equal(fixture.turn.turned, false);
});

await test('any other end of the drag sends nothing and puts the avatar back as it was at the press', () => {
    const fixture = setup();

    dragRight(fixture);
    fixture.commands.cancelAvatarTurn(fixture.turn);

    assert.equal(fixture.sent.length, 0);
    assert.deepEqual({ ...fixture.turns.at(-1) }, { id: OWN, body: 90, head: 135 });
    assert.equal(fixture.turn.tracker, undefined);
});

await test('a move with the button up ends the turn as any other event does', () => {
    const fixture = setup();

    dragRight(fixture);

    assert.equal(fixture.commands.moveAvatarTurn(fixture.turn, 300, 100, false), false);
    assert.equal(fixture.turn.tracker, undefined);
    assert.deepEqual({ ...fixture.turns.at(-1) }, { id: OWN, body: 90, head: 135 });
});

await test('a release before the drag turned anything sends nothing and turns nothing back', () => {
    const fixture = setup();

    fixture.commands.pressAvatarTurn(fixture.turn, 100, 100, false, false, false);
    assert.equal(fixture.commands.moveAvatarTurn(fixture.turn, 102, 100, true), false, 'a move within 4 px goes on to the room');
    fixture.commands.releaseAvatarTurn(fixture.send, fixture.turn);

    assert.equal(fixture.sent.length, 0);
    assert.equal(fixture.turns.length, 0);
    assert.equal(fixture.turn.turned, false);
});

await test('a quick drag drops the turn and goes on to the room', () => {
    const fixture = setup();

    fixture.commands.pressAvatarTurn(fixture.turn, 100, 100, false, false, false);
    fixture.at(100);

    assert.equal(fixture.commands.moveAvatarTurn(fixture.turn, 120, 100, true), false);
    assert.equal(fixture.turn.tracker, undefined);
    assert.equal(fixture.turn.turned, false);
});

await test('a turn starts only on the own avatar, standing or sitting where it may stand up, with no modifier, nothing placed and no spectating', () => {
    const started = (options, press = [ false, false, false ]) => {
        const fixture = setup(options);

        fixture.commands.pressAvatarTurn(fixture.turn, 100, 100, ...press);

        return !!fixture.turn.tracker;
    };
    const floorSitter = avatar(OWN, 'user', { [POSTURE]: 'sit', [CAN_STAND_UP]: true });
    const seated = avatar(OWN, 'user', { [POSTURE]: 'sit', [CAN_STAND_UP]: false });
    const walking = avatar(OWN, 'user', { [POSTURE]: 'mv' });
    const lying = avatar(OWN, 'user', { [POSTURE]: 'lay', [CAN_STAND_UP]: true });
    const chair = { id: 50, type: 'chair' };

    assert.equal(started({}), true);
    assert.equal(started({ hits: [ chair, floorSitter ] }), true, 'the first avatar hit counts, whatever furni is in front of it');
    assert.equal(started({ hits: [ seated ] }), false, 'a seat holds the sitter');
    assert.equal(started({ hits: [ walking ] }), false);
    assert.equal(started({ hits: [ lying ] }), false);
    assert.equal(started({ hits: [ avatar(OTHER, 'user', { [POSTURE]: 'std' }), avatar(OWN, 'user', { [POSTURE]: 'std' }) ] }), false, 'another user in front of the own avatar');
    assert.equal(started({ hits: [ chair ] }), false);
    assert.equal(started({ spectator: true }), false);
    assert.equal(started({ selectedObject: { objectId: 9 } }), false);
    assert.equal(started({}, [ true, false, false ]), false);
    assert.equal(started({}, [ false, true, false ]), false);
    assert.equal(started({}, [ false, false, true ]), false);
});

await test('an avatar with no head direction yet turns back to its body\'s', () => {
    const fixture = setup({ hits: [ avatar(OWN, 'user', { [POSTURE]: 'std' }, 270) ] });

    fixture.commands.pressAvatarTurn(fixture.turn, 100, 100, false, false, false);

    assert.equal(fixture.turn.tracker.headDegrees, 270);
});
