import assert from 'node:assert/strict';
import { test } from 'node:test';

import { IObjectData, IRoomObjectModel, LegacyDataType, MapDataType, RoomObjectVariableEnum, StringDataType } from '@nitrodevco/nitro-api';

import { getFurnitureImageKey } from '../src/utils/furnitureImageKey';

/** A furni in the room with that stuff data, as `FurnitureLogic` writes it into the model. */
const furni = (type: string, data: IObjectData, colorIndex = 0, extras = NaN) => {
    const values = new Map<RoomObjectVariableEnum, unknown>([ [ RoomObjectVariableEnum.FurnitureColor, colorIndex ], [ RoomObjectVariableEnum.FurnitureExtras, extras ] ]);
    const model = {
        getValue: (key: RoomObjectVariableEnum) => values.get(key),
        setValue: (key: RoomObjectVariableEnum, value: unknown) => void values.set(key, value),
    } as unknown as IRoomObjectModel;

    data.writeRoomObjectModel(model);

    return { type, model };
};

const block = (state: string, r: string, g: string, b: string) => {
    const data = new MapDataType();

    data.setData({ state, r, g, b });

    return furni('bc_block_0_recolorable', data);
};

const legacy = (state: string) => {
    const data = new LegacyDataType();

    data.setString(state);

    return data;
};

// Reported 2026-12-25: a recolored Builders Club block stayed white in its infostand.
void test('a recolorable is drawn again in another colour or state, and not for the same ones', () => {
    const key = getFurnitureImageKey(block('0', '255', '54', '0'));

    assert.equal(getFurnitureImageKey(block('0', '255', '54', '0')), key);
    assert.notEqual(getFurnitureImageKey(block('0', '0', '255', '204')), key);
    assert.notEqual(getFurnitureImageKey(block('1', '255', '54', '0')), key);
});

void test('a recolor that writes into the map the model already has is seen (Room.updateFurnitureColor)', () => {
    const object = block('0', '255', '54', '0');
    const before = getFurnitureImageKey(object);
    const data = new MapDataType();

    data.initializeFromRoomObjectModel(object.model);
    data.data['r'] = '0';
    data.writeRoomObjectModel(object.model);

    assert.notEqual(getFurnitureImageKey(object), before);
});

void test('what else getRoomObjectImage draws from counts: type, colour index, extras and a guild\'s data', () => {
    const guild = (color: string) => {
        const data = new StringDataType();

        data.setValue([ '0', '2', 'b01', color, 'ffffff' ]);

        return furni('guild_chair', data);
    };

    const key = getFurnitureImageKey(furni('chair', legacy('0')));

    assert.notEqual(getFurnitureImageKey(furni('table', legacy('0'))), key);
    assert.notEqual(getFurnitureImageKey(furni('chair', legacy('0'), 2)), key);
    assert.notEqual(getFurnitureImageKey(furni('chair', legacy('0'), 0, 3004)), key);
    assert.notEqual(getFurnitureImageKey(guild('ff0000')), getFurnitureImageKey(guild('00ff00')));
});

// `getRoomObjectImage` passes no stuff data for `furniture_data_format` 0, so such a furni is drawn in its first state.
void test('a legacy state change asks for no new picture', () => {
    assert.equal(getFurnitureImageKey(furni('lamp', legacy('1'))), getFurnitureImageKey(furni('lamp', legacy('0'))));
});

// Reported 2026-12-26: a badge case showed its badge in the room and none in its infostand, which was
// drawn before the badge had loaded and never again.
void test('a furni that shows a badge is drawn again once the badge has loaded', () => {
    for (const variable of [ RoomObjectVariableEnum.FurnitureBadgeAssetName, RoomObjectVariableEnum.FurnitureGuildCustomizedAssetName ]) {
        const data = new StringDataType();

        data.setValue([ '0', 'HC1', 'Claudia', '26-12-2026' ]);

        const object = furni('badge_display', data);
        const before = getFurnitureImageKey(object);

        object.model.setValue(variable, 'badge_HC1');

        assert.notEqual(getFurnitureImageKey(object), before);
    }
});
