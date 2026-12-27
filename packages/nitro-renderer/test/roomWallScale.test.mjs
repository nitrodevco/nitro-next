/**
 * The unit of a room's wall locations comes from its floor plan, as in Flash
 * (`RoomMessageHandler.onFloorHeightMap`: `legacyGeometry.scale = parser.scale`, which
 * `FloorHeightMapMessageParser` makes 32 when its first boolean is set and 64 otherwise).
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { createLoader, loadModule } from '../../../tools/load-source.mjs';

const source = path => new URL(`../../${path}`, import.meta.url);

const { Vector3d } = loadModule(readFileSync(source('nitro-api/src/utils/Vector3d.ts'), 'utf8'), {});
const api = {
    Vector3d,
    RoomGeometryScaleType: { ZoomedIn: 64, ZoomedOut: 32 },
    RoomObjectVariableEnum: { CameraInitX: 'cameraInitX', CameraInitY: 'cameraInitY', CameraInitZ: 'cameraInitZ' },
    RoomZoomEvent: class {},
    SpecialRoomEffectType: {},
};

class Point {
    constructor(x = 0, y = 0) {
        this.x = x;
        this.y = y;
    }
}

const loadHandler = () => {
    const load = createLoader();
    const { RoomPlaneParser } = load(source('nitro-renderer/src/room/object/RoomPlaneParser.ts'), { '@nitrodevco/nitro-api': api, 'pixi.js': { Point } });
    const { LegacyWallGeometry } = load(source('nitro-renderer/src/room/utils/LegacyWallGeometry.ts'), { '@nitrodevco/nitro-api': api });
    const renderer = { RoomPlaneParser, LegacyWallGeometry, RoomRotatingEffect: {}, RoomShakingEffect: {} };
    const utils = load(source('nitro-react/src/utils/roomMapping.ts'), { '@nitrodevco/nitro-api': api, '@nitrodevco/nitro-renderer': renderer });
    const packets = Object.fromEntries([ 'FloorHeightMapMessage', 'HeightMapMessage', 'HeightMapUpdateMessage', 'RoomEntryTileMessage', 'RoomPropertyMessage', 'RoomVisualizationSettingsMessage', 'SpecialRoomEffectMessage' ].map(name => [ name, class {} ]));
    const geometries = [];
    const room = {
        applyRoomMap: () => {},
        setLegacyGeometry: geometry => geometries.push(geometry),
        setRoomValue: () => {},
        updateAreaHide: () => {},
    };
    const state = { drawnBeforeEntry: false };
    const { registerRoomMappingHandlers } = load(source('nitro-react/src/handlers/room/registerRoomMappingHandlers.ts'), {
        '@nitrodevco/nitro-api': api,
        '@nitrodevco/nitro-packets': packets,
        '@nitrodevco/nitro-renderer': renderer,
        '#base/commands': { noteRoomFloorModel: () => {}, wasDrawnBeforeEntry: () => state.drawnBeforeEntry },
        '#base/context/room': { getRoom: () => room, inRoomStoreScope: () => false, roomStore: { getState: () => ({ setHeightMap: () => {}, setHeightMapUpdates: () => {} }) } },
        '#base/context/system': { configInteger: (_key, value) => value },
        '#base/utils': utils,
        '../packetSubscriptions': { on: (type, handler) => ({ type, handler }), subscribeAll: (_subscribe, list) => list },
    });
    const handlers = registerRoomMappingHandlers({ subscribe: () => {} });
    const onFloorHeightMap = handlers.find(entry => entry.type === packets.FloorHeightMapMessage).handler;
    // `model_i`'s shape: a wall row and a wall column round a flat floor, the door on the left wall.
    const modelData = [ 'xxxxxxxxxx', ...Array.from({ length: 5 }, () => 'x000000000') ].join('\r');
    const send = scaleType => onFloorHeightMap({ scaleType, fixedWallsHeight: -1, modelData, areaHideData: [], cameraInitX: 0, cameraInitY: 0, cameraInitZ: 0 });

    return { geometries, send, state };
};

const at = (geometry, location) => {
    const { width, height, localX, localY, direction } = geometry.getLocationFromString(location);
    const { x, y, z } = geometry.getLocation(width, height, localX, localY, direction);

    return [ x, y, z ];
};

await test('a floor plan sent with the scale flag counts its wall locations in 32', () => {
    const { geometries, send } = loadHandler();

    send(true);

    const geometry = geometries.at(-1);

    assert.equal(geometry.scale, 32);
    // A wall tile stands at the wall's height (3.6), and an offset counts twice what it does at 64.
    assert.deepEqual(at(geometry, ':w=0,1 l=0,31 l'), [ 0.5, 1.5, 3.6 - (23 / 16) ]);
    assert.deepEqual(at(geometry, ':w=8,0 l=13,32 r'), [ 8 + (13 / 16) - 0.5, 0.5, 3.6 - (25.5 / 16) ]);
    assert.equal(geometry.getOldLocationString(new Vector3d(8.3125, 0.5, 3.6 - (25.5 / 16)), 180), ':w=8,0 l=13,32 r');
});

await test('a floor plan sent without the flag keeps 64', () => {
    const { geometries, send } = loadHandler();

    send(false);

    const geometry = geometries.at(-1);

    assert.equal(geometry.scale, 64);
    assert.deepEqual(at(geometry, ':w=0,1 l=0,31 l'), [ 0.5, 1.5, 3.6 - (15 / 32) ]);
});

await test('a room drawn before entry is built again when only the scale differs', () => {
    const { geometries, send, state } = loadHandler();

    state.drawnBeforeEntry = true;
    send(false);
    send(false);

    assert.equal(geometries.length, 1, 'the same plan is not built twice');

    send(true);

    assert.equal(geometries.length, 2);
    assert.equal(geometries.at(-1).scale, 32);
});
