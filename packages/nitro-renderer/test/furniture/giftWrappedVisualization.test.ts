/**
 * The gift window's preview (`CatalogGiftWrappingView`): a present drawn from an `extras` of
 * `box * 1000 + ribbon` and no data. Flash's `RoomObjectDataUpdateMessage` holds its state in an
 * `int`, so no data is state 0, the only one `FurnitureGiftWrappedFireworksVisualization` draws the
 * box and the ribbon in.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { GetObjectDataForFlags, IAssetData, IGraphicAssetCollection, IObjectVisualizationData, IRoomObjectSpriteVisualization, ObjectDataFlagsEnum, RoomGeometryScaleType, RoomObjectVariableEnum, Vector3d } from '@nitrodevco/nitro-api';

import { AnimatedFurnitureVisualizationData, FurnitureGiftWrappedFireworksVisualization, FurnitureGiftWrappedVisualization, FurniturePresentLogic, FurnitureVisualizationData, ObjectDataUpdateMessage, RoomGeometry, RoomObject } from '../../src';

const ASSET = { type: 'present', visualizations: [ { size: 64, layerCount: 3, angle: 45, directions: [ { id: 0 } ] } ] } as unknown as IAssetData;

/** The assets a present with these extras asks for when it is drawn once, its data an empty string. */
const assetsAsked = (visualization: IRoomObjectSpriteVisualization, data: IObjectVisualizationData, extras: number): string[] => {
    const asked = new Set<string>();
    const object = new RoomObject(1, 1, 'present');
    const logic = new FurniturePresentLogic();

    assert.ok(data.initialize(ASSET));
    assert.ok(visualization.initialize(data));

    visualization.asset = {
        addReference: () => undefined,
        removeReference: () => undefined,
        getAsset: (name: string) => {
            asked.add(name);

            return undefined;
        },
    } as unknown as IGraphicAssetCollection;
    visualization.object = object;
    object.setVisualization(visualization);
    object.setLogic(logic);
    object.model.setValue(RoomObjectVariableEnum.FurnitureExtras, String(extras));

    const objectData = GetObjectDataForFlags(ObjectDataFlagsEnum.Legacy);

    objectData.initializeFromRoomObjectModel(object.model);

    const state = parseInt(objectData.getLegacyString());

    assert.ok(Number.isNaN(state), 'a preview has no data to read a state from');

    object.processUpdateMessage(new ObjectDataUpdateMessage(state, objectData));
    visualization.update(new RoomGeometry(RoomGeometryScaleType.ZoomedIn, new Vector3d(-135, 30, 0), new Vector3d(11, 11, 5)), 0, true, false);

    return [ ...asked ].sort();
};

// Reported by players, 2026-12-25: every box and ribbon drew as the first.
void test('a present with fireworks and no data draws the box and the ribbon its extras name, and its shadow', () => {
    const drawn = (extras: number) => assetsAsked(new FurnitureGiftWrappedFireworksVisualization(), new AnimatedFurnitureVisualizationData(), extras);

    assert.deepEqual(drawn(5003), [ 'present_64_a_0_5', 'present_64_b_0_5', 'present_64_c_0_3', 'present_64_sd_0_0' ]);
    assert.deepEqual(drawn(0), [ 'present_64_a_0_0', 'present_64_b_0_0', 'present_64_c_0_0', 'present_64_sd_0_0' ]);
});

void test('a present without fireworks draws them too, every layer past the box taking the ribbon', () => {
    assert.deepEqual(
        assetsAsked(new FurnitureGiftWrappedVisualization(), new FurnitureVisualizationData(), 5003),
        [ 'present_64_a_0_5', 'present_64_b_0_5', 'present_64_c_0_3', 'present_64_sd_0_3' ],
    );
});
