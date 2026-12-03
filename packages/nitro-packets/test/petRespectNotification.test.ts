/**
 * Build 128's `PetRespectNotificationParser` reads its `PetData` with `includesRoom: false`: the
 * respect notification has no room for the pet, whatever the session announced, while the inventory's
 * pet packets still carry one for `pet_inventory_locations`.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { setClientCapabilities } from '../src/ClientCapabilities';
import { PetAddedToInventoryEventMessage } from '../src/incoming/Inventory/Pets/PetAddedToInventoryEventMessage';
import { PetRespectNotificationEventMessage } from '../src/incoming/Users/PetRespectNotificationEventMessage';

/** A wrapper over typed values, as the client's `IMessageDataWrapper` reads them, failing on a read past them or of another type. */
const wrapperOf = (values: unknown[]) => {
    const queue = [ ...values ];
    const take = (type: string) => {
        assert.ok(queue.length, `read past the packet (${type})`);

        const value = queue.shift();

        assert.equal(typeof value, type);

        return value;
    };

    const wrapper = {
        readInt: () => take('number'),
        readString: () => take('string'),
        readBoolean: () => take('boolean'),
        get bytesAvailable() { return queue.length > 0; },
    } as unknown as IMessageDataWrapper;

    return { wrapper, left: () => queue.length };
};

/** A monster plant in room 31, as `PetData` reads it up to its rarity level. */
const plant = { id: 9, name: 'Fern', figureData: { typeId: 16, paletteId: 0, color: 'ffffff', breedId: 2, customParts: [ 1, 2, 3 ] }, level: 7, rarityLevel: 6 };
const plantValues = [ 9, 'Fern', 16, 0, 'ffffff', 2, 1, 1, 2, 3, 7, 6 ];
const plantRoom = [ 31, 'Greenhouse', 'Plants only' ];

void test('the respect notification\'s pet ends on its rarity level, with or without pet_inventory_locations', () => {
    for (const announced of [ [], [ 'pet_inventory_locations' ] ]) {
        setClientCapabilities(announced);

        const { wrapper, left } = wrapperOf([ 2, 77, ...plantValues ]);
        const data = new PetRespectNotificationEventMessage().parse(wrapper);

        assert.equal(left(), 0, announced.join());
        assert.deepEqual(data, { respect: 2, petOwnerId: 77, petData: { ...plant, room: null }, petId: 9, isTreat: true });
    }

    setClientCapabilities([]);
});

void test('a server that still sends the room leaves it unread at the end of the respect notification', () => {
    setClientCapabilities([ 'pet_inventory_locations' ]);

    const { wrapper, left } = wrapperOf([ 2, 77, ...plantValues, ...plantRoom ]);
    const data = new PetRespectNotificationEventMessage().parse(wrapper);

    assert.equal(left(), plantRoom.length);
    assert.equal(data.petData.room, null);
    assert.equal(data.petData.rarityLevel, 6);

    setClientCapabilities([]);
});

void test('the inventory\'s pet packets still read the room for pet_inventory_locations', () => {
    setClientCapabilities([ 'pet_inventory_locations' ]);

    const { wrapper, left } = wrapperOf([ ...plantValues, ...plantRoom, true ]);

    assert.deepEqual(new PetAddedToInventoryEventMessage().parse(wrapper).pet, { ...plant, room: { id: 31, name: 'Greenhouse', description: 'Plants only' } });
    assert.equal(left(), 0);

    setClientCapabilities([]);
});
