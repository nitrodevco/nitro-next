/**
 * The furni area menu (`RoomDesktop.unk_da51e0`, `FurniChooserWidget.unk_89b029`,
 * `UnknownClass_2b0901`): where it is put beside the cursor (`utils/furniAreaMenu.ts`), the canvas
 * hit test that lists every object under a point (`RoomSpriteCanvas.getRoomObjectsAt`, build 116's
 * `unk_286b30`), and the menu's rows over the real chooser commands - which objects give one (the
 * furni since build 116; the users, pets and bots since build 128, with a face, a room object image
 * or, for a blocked user, nothing), the gates that open no menu, and a removed object dropping its row.
 *
 * Runs the real modules with the room, the canvas's sprites and the stores stubbed.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

import { classMembers, loadModule, transpile } from './load-source.mjs';

const { placeFurniAreaMenu, furniAreaMenuHitTolerance } = loadModule(readFileSync(new URL('../packages/nitro-react/src/utils/furniAreaMenu.ts', import.meta.url), 'utf8'), {}, { Math });

/** `furni_area_menu`: rows 38 high, 1 apart, in a list 218 wide; the room view 1000 x 700. */
const place = (rowCount, anchorX, anchorY, view = { viewWidth: 1000, viewHeight: 700 }) => ({ ...placeFurniAreaMenu({ rowCount, rowHeight: 38, spacing: 1, width: 218, anchorX, anchorY, ...view }) });

await test('the menu is as tall as its rows up to 8, and scrolls past them', () => {
    assert.equal(place(1, 300, 300).height, 38);
    assert.equal(place(3, 300, 300).height, (3 * 38) + 2);
    assert.equal(place(8, 300, 400).height, (8 * 38) + 7);
    assert.equal(place(20, 300, 400).height, (8 * 38) + 7);
});

await test('right of the cursor when it fits, else left of it; above it when there is room, else below', () => {
    assert.deepEqual(place(1, 300, 300), { x: 312, y: 256, width: 218, height: 38 });
    // 1000 - 218 - 12 = 770 is the last x it fits right of.
    assert.equal(place(1, 770, 300).x, 782);
    assert.equal(place(1, 771, 300).x, 771 - 218 - 12);
    // Above while the cursor is at least the height and the gap down.
    assert.equal(place(1, 300, 44).y, 0);
    assert.equal(place(1, 300, 43).y, 49);
});

await test('the menu stays inside the room view, never past its left or top edge, and never bigger', () => {
    assert.equal(place(1, 100, 300, { viewWidth: 200, viewHeight: 700 }).x, 0, 'no room either side');
    assert.equal(place(1, 100, 300, { viewWidth: 200, viewHeight: 700 }).width, 200);
    assert.equal(place(8, 300, 100, { viewWidth: 1000, viewHeight: 200 }).height, 200);
    assert.equal(place(8, 300, 100, { viewWidth: 1000, viewHeight: 200 }).y, 0, 'below the cursor, pulled up to fit');
    assert.equal(place(3, 300, 690).y, 690 - 116 - 6, 'above the cursor at the foot of the view');
    assert.equal(place(3, 300, 20).y, 26);
});

await test('furni are looked for within round(scale * 0.2) px: 13 at the normal scale, 6 zoomed out', () => {
    assert.equal(furniAreaMenuHitTolerance(64), 13);
    assert.equal(furniAreaMenuHitTolerance(32), 6);
});

// `RoomSpriteCanvas.getRoomObjectsAt`, run on a canvas with stub sprites.
const canvasSource = readFileSync(new URL('../packages/nitro-renderer/src/room/RoomSpriteCanvas.ts', import.meta.url), 'utf8');
const canvasMembers = classMembers(canvasSource, [ 'getRoomObjectsAt' ]);

assert.equal(canvasMembers.length, 1);

const Canvas = runInNewContext(transpile(`class Subject { ${canvasMembers.join('\n')} }; Subject;`, { format: 'script' }), { Map, Math, parseInt });

/** A sprite of object `id` covering x `[x, x + width)` on row 0, hit where it covers within the tolerance. */
const sprite = (id, x, width, extra = {}) => ({
    label: String(id),
    x,
    y: 0,
    skipMouseHandling: false,
    containsXYWithin(localX, localY, tolerance) {
        this.tested = { localX, localY, tolerance };

        return (localY === 0) && (localX >= -tolerance) && (localX < width + tolerance);
    },
    ...extra,
});

const canvasWith = (sprites, { screenOffsetX = 0, screenOffsetY = 0, displayScale = 1 } = {}) => Object.assign(new Canvas(), {
    _activeSpriteCount: sprites.length,
    _screenOffsetX: screenOffsetX,
    _screenOffsetY: screenOffsetY,
    displayScale,
    getExtendedSprite: index => sprites[index],
    getExtendedSpriteIdentifier: item => item.label,
    _room: { getRoomObjectByInstanceId: id => ((id === 99) ? undefined : { id }) },
});

const ids = objects => [ ...objects ].map(object => object.id);

await test('every object under the point, front-most first, each once, passing over the sprites that skip the mouse', () => {
    // The display's last child is drawn on top.
    const sprites = [ sprite(1, 0, 50), sprite(2, 10, 20), sprite(1, 5, 10), sprite(3, 0, 50, { skipMouseHandling: true }), sprite(4, 40, 10) ];
    const canvas = canvasWith(sprites);

    assert.deepEqual(ids(canvas.getRoomObjectsAt(12, 0)), [ 1, 2 ], 'the top sprite of 1 is under the point: 1 is in front of 2');
    assert.deepEqual(ids(canvas.getRoomObjectsAt(45, 0)), [ 4, 1 ]);
    assert.deepEqual(ids(canvas.getRoomObjectsAt(60, 0)), []);
    assert.deepEqual(ids(canvas.getRoomObjectsAt(60, 0, 11)), [ 4, 1 ], 'within the tolerance');
    assert.equal(sprites[3].tested, undefined, 'a sprite that skips the mouse is not tested');
});

await test('the point is the mouse events\': off the screen offset, over the display scale, whole', () => {
    const tested = sprite(5, 20, 10);
    const canvas = canvasWith([ tested ], { screenOffsetX: 100, screenOffsetY: -40, displayScale: 2 });

    assert.deepEqual(ids(canvas.getRoomObjectsAt(145, -40, 3)), [ 5 ]);
    assert.deepEqual({ ...tested.tested }, { localX: 2, localY: 0, tolerance: 3 }, '(145 - 100) / 2 = 22.5, whole 22, less the sprite\'s 20');
});

await test('a sprite of no object of the room lists nothing', () => {
    assert.deepEqual(ids(canvasWith([ sprite(99, 0, 50), sprite(7, 0, 50) ]).getRoomObjectsAt(10, 0)), [ 7 ]);
});

// The menu's rows, over the real chooser commands.
const FLOOR = 10;
const WALL = 20;
const UNIT = 100;
const ROOM = 0;
const TYPE_ID = 'furniture_type_id';
const OWNER = 'furniture_owner_name';
const EXTRAS = 'furniture_extras';
const FIGURE = 'figure';
const CHOOSER_DISABLED = 'chooser_disabled';
/** `RoomObjectUserType`. */
const USER = 1;
const PET = 2;
const BOT = 3;

const object = (id, type, values = {}) => ({ id, type, model: { getValue: key => values[key] } });

/** A unit's room user data, by its room object id. */
const user = (objectId, name, userType, webID = objectId) => ({ objectId, name, userType, webID });

const setup = ({ hits = [], config = {}, selectedObject = undefined, scale = 64, users = {}, blocked = [], chooserDisabled = 0, controllerLevel = 0 } = {}) => {
    const state = { selectedObject, furniAreaMenu: undefined, furniChooserItems: undefined, usersByRoomObjectId: users, controllerLevel };
    const tolerances = [];

    state.setFurniAreaMenu = menu => (state.furniAreaMenu = menu);
    state.setFurniChooserItems = items => (state.furniChooserItems = items);

    const categories = { chair: FLOOR, table: FLOOR, poster: WALL, shelf: WALL, user: UNIT, bot: UNIT, dog: UNIT, room: ROOM };
    const room = {
        canvas: { geometry: { scale }, getRoomObjectsAt: (x, y, tolerance) => (tolerances.push({ x, y, tolerance }), hits) },
        getRoomObjectCategoryForType: type => categories[type.replace(/[0-9]+$/, '')],
        getRoomObjectsForCategory: () => [],
        getRoomValue: key => ((key === CHOOSER_DISABLED) ? chooserDisabled : undefined),
    };
    const exports = {};
    const modules = {
        '@nitrodevco/nitro-api': {
            RoomControllerLevelEnum: { None: 0, Guest: 1 },
            RoomObjectCategoryEnum: { Floor: FLOOR, Wall: WALL, Unit: UNIT },
            RoomObjectUserType: { User: USER, Pet: PET, Bot: BOT },
            // `getRealType`: a bot is drawn as a user.
            RoomObjectUserTypeUtils: { getAvatarRealTypeByName: type => ({ user: USER, bot: USER, rentable_bot: USER, pet: PET })[type] },
            RoomObjectVariableEnum: { FurnitureTypeId: TYPE_ID, FurnitureOwnerName: OWNER, FurnitureExtras: EXTRAS, Figure: FIGURE, ChooserDisabled: CHOOSER_DISABLED },
        },
        '@nitrodevco/nitro-renderer': { GetRoomEngine: () => ({ getFurnitureFloorIconUrl: typeId => `floor/${typeId}`, getFurnitureWallIconUrl: (typeId, extra) => `wall/${typeId}/${extra}` }) },
        '#base/context/room': { getRoom: () => room, roomStore: { getState: () => state } },
        '#base/context/system': {
            systemStore: { getState: () => ({ localizations: { poster_5_name: 'Poster five' }, floorItems: { 1: { localizedName: 'Chair' }, 2: { localizedName: 'Table' } }, wallItems: { 3: { localizedName: 'Shelf' } } }) },
            // `configBoolean(key, true)`: unset is on.
            configBoolean: (key, fallback) => config[key] ?? fallback,
        },
        '#base/context/user': { userStore: { getState: () => ({ blockedUserIds: blocked }) } },
        '#base/utils': { furniAreaMenuHitTolerance },
    };

    runInNewContext(transpile(readFileSync(new URL('../packages/nitro-react/src/commands/room/roomChooserCommands.ts', import.meta.url), 'utf8')), { exports, require: name => modules[name] ?? {}, Number });

    return { commands: exports, state, tolerances };
};

const rowsOf = state => state.furniAreaMenu && [ ...state.furniAreaMenu.rows ].map(row => ({ id: row.id, category: row.category, name: row.name, icon: row.icon && { ...row.icon }, blocked: row.blocked }));

await test('a right click lists the floor and wall furni under it, front-most first, with their names and icons', () => {
    const hits = [
        object(5, 'chair', { [TYPE_ID]: 1, [OWNER]: 'bob' }),
        object(6, 'poster5', { [TYPE_ID]: 4, [EXTRAS]: '5' }),
        object(7, 'shelf', { [TYPE_ID]: 3, [EXTRAS]: '' }),
        object(-1, 'table', { [TYPE_ID]: 2 }),
        object(8, 'table'),
        object(0, 'room'),
    ];
    const { commands, state, tolerances } = setup({ hits });

    assert.equal(commands.openFurniAreaMenu(300, 200), true);
    assert.deepEqual(rowsOf(state), [
        { id: 5, category: FLOOR, name: 'Chair', icon: { kind: 'furni', url: 'floor/1' }, blocked: false },
        { id: 6, category: WALL, name: 'Poster five', icon: { kind: 'furni', url: 'wall/4/5' }, blocked: false },
        { id: 7, category: WALL, name: 'Shelf', icon: { kind: 'furni', url: 'wall/3/' }, blocked: false },
        { id: 8, category: FLOOR, name: 'table', icon: undefined, blocked: false },
    ], 'no row for the ghost being placed (id -1) or the room; no icon without a type id');
    assert.deepEqual({ x: state.furniAreaMenu.x, y: state.furniAreaMenu.y, closeAfterClick: state.furniAreaMenu.closeAfterClick }, { x: 300, y: 200, closeAfterClick: true });
    assert.deepEqual({ ...tolerances[0] }, { x: 300, y: 200, tolerance: 13 });
});

await test('build 128: the users, pets and bots under it are listed too, by their room user data, in their place', () => {
    const hits = [
        object(9, 'user', { [FIGURE]: 'hd-180-1' }),
        object(5, 'chair', { [TYPE_ID]: 1 }),
        object(10, 'dog', { [FIGURE]: '0 0 ffffff' }),
        object(11, 'bot', { [FIGURE]: 'hd-190-1' }),
        object(12, 'user', { [FIGURE]: '' }),
        object(13, 'user', { [FIGURE]: 'hd-200-1' }),
    ];
    const users = { 9: user(9, 'Alice', USER), 10: user(10, 'Rex', PET), 11: user(11, 'Frank', BOT), 12: user(12, 'Nobody', USER) };
    const { commands, state } = setup({ hits, users });

    assert.equal(commands.openFurniAreaMenu(1, 1), true);
    assert.deepEqual(rowsOf(state), [
        { id: 9, category: UNIT, name: 'Alice', icon: { kind: 'face', figure: 'hd-180-1' }, blocked: false },
        { id: 5, category: FLOOR, name: 'Chair', icon: { kind: 'furni', url: 'floor/1' }, blocked: false },
        { id: 10, category: UNIT, name: 'Rex', icon: { kind: 'object', objectType: 'dog', figure: '0 0 ffffff' }, blocked: false },
        { id: 11, category: UNIT, name: 'Frank', icon: { kind: 'face', figure: 'hd-190-1' }, blocked: false },
        { id: 12, category: UNIT, name: 'Nobody', icon: undefined, blocked: false },
    ], 'a bot gets a face as a user does, a figure-less user no icon, a unit with no user data no row');
    assert.equal(state.furniAreaMenu.rows[0].type, USER, 'a unit row carries its user type, as the user chooser\'s does');
});

await test('a blocked user is a row without an icon; only a user is ever blocked', () => {
    const hits = [ object(9, 'user', { [FIGURE]: 'hd-180-1' }), object(11, 'bot', { [FIGURE]: 'hd-190-1' }) ];
    const users = { 9: user(9, 'Alice', USER, 900), 11: user(11, 'Frank', BOT, 900) };
    const { commands, state } = setup({ hits, users, blocked: [ 900 ] });

    commands.openFurniAreaMenu(1, 1);

    assert.deepEqual(rowsOf(state), [
        { id: 9, category: UNIT, name: 'Alice', icon: undefined, blocked: true },
        { id: 11, category: UNIT, name: 'Frank', icon: { kind: 'face', figure: 'hd-190-1' }, blocked: false },
    ]);
});

await test('while the room disables the user chooser, the units are left out - but not for one with rights', () => {
    const hits = [ object(9, 'user', { [FIGURE]: 'hd-180-1' }), object(5, 'chair', { [TYPE_ID]: 1 }) ];
    const users = { 9: user(9, 'Alice', USER) };
    const disabled = setup({ hits, users, chooserDisabled: 1 });

    disabled.commands.openFurniAreaMenu(1, 1);
    assert.deepEqual(rowsOf(disabled.state).map(row => row.id), [ 5 ]);

    const unitsOnly = setup({ hits: [ hits[0] ], users, chooserDisabled: 1 });

    assert.equal(unitsOnly.commands.openFurniAreaMenu(1, 1), false, 'no row, no menu');

    const rights = setup({ hits, users, chooserDisabled: 1, controllerLevel: 1 });

    rights.commands.openFurniAreaMenu(1, 1);
    assert.deepEqual(rowsOf(rights.state).map(row => row.id), [ 9, 5 ]);
});

await test('whether a row\'s click closes the menu is read as it opens: unset is on', () => {
    const { commands, state } = setup({ hits: [ object(5, 'chair', { [TYPE_ID]: 1 }) ], config: { 'overlapping.furni.selector.closeafterclick.desktop.enabled': false } });

    commands.openFurniAreaMenu(10, 10);

    assert.equal(state.furniAreaMenu.closeAfterClick, false);
});

await test('zoomed out, the tolerance is the smaller scale\'s', () => {
    const { commands, tolerances } = setup({ hits: [ object(5, 'chair', { [TYPE_ID]: 1 }) ], scale: 32 });

    commands.openFurniAreaMenu(10, 10);

    assert.equal(tolerances[0].tolerance, 6);
});

await test('nothing listable under the click, an object being placed or moved, or the menu switched off: no menu, and an open one stays', () => {
    const chair = object(5, 'chair', { [TYPE_ID]: 1 });
    const empty = setup({ hits: [ object(9, 'user'), object(0, 'room') ] });

    assert.equal(empty.commands.openFurniAreaMenu(1, 1), false, 'a unit without room user data gives no row');
    assert.equal(empty.state.furniAreaMenu, undefined);

    const placing = setup({ hits: [ chair ], selectedObject: { objectId: 1 } });

    placing.state.furniAreaMenu = { rows: [ { id: 1, category: FLOOR } ], x: 0, y: 0 };
    assert.equal(placing.commands.openFurniAreaMenu(1, 1), false);
    assert.equal(placing.state.furniAreaMenu.rows.length, 1, 'build 116 returns before closing the open one');
    assert.equal(placing.tolerances.length, 0);

    const off = setup({ hits: [ chair ], config: { 'overlapping.furni.selector.desktop.enabled': false } });

    assert.equal(off.commands.openFurniAreaMenu(1, 1), false);
    assert.equal(off.tolerances.length, 0);
});

await test('a right click that finds nothing still closes the menu that was open', () => {
    const { commands, state } = setup({ hits: [] });

    state.furniAreaMenu = { rows: [ { id: 1, category: FLOOR } ], x: 0, y: 0 };

    assert.equal(commands.openFurniAreaMenu(1, 1), false);
    assert.equal(state.furniAreaMenu, undefined);
});

await test('an object that leaves the room drops its row, and the menu closes with the last; opening the chooser closes it', () => {
    const hits = [ object(5, 'chair', { [TYPE_ID]: 1 }), object(5, 'shelf', { [TYPE_ID]: 3 }), object(5, 'user', { [FIGURE]: 'hd-180-1' }) ];
    const { commands, state } = setup({ hits, users: { 5: user(5, 'Alice', USER) } });

    commands.openFurniAreaMenu(1, 1);
    assert.equal(state.furniAreaMenu.rows.length, 3);

    commands.removeFurniAreaMenuRow(5, UNIT);
    assert.deepEqual(rowsOf(state).map(row => row.category), [ FLOOR, WALL ], 'another category\'s object of the same id is not the row');

    commands.removeFurniAreaMenuRow(5, FLOOR);
    assert.deepEqual(rowsOf(state).map(row => row.category), [ WALL ]);

    commands.removeFurniAreaMenuRow(5, WALL);
    assert.equal(state.furniAreaMenu, undefined);

    commands.openFurniAreaMenu(1, 1);
    commands.openFurniChooser();
    assert.equal(state.furniAreaMenu, undefined);
});
