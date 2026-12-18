/**
 * A recycler prize box opened as `EcotronBoxFurniWidget` and `FurnitureEcotronBoxWidgetHandler`
 * open it: the open goes out as the gift's `PresentOpen` (it went out as a plain furni use, which
 * no server opens a box on), once, and the server's `PresentOpened` comes back to the box's card
 * only while its open waits.
 */
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';

import { RoomObjectCategoryEnum, RoomObjectWidgetRequestEvent } from '@nitrodevco/nitro-api';
import { PresentOpenComposer, PresentOpenedMessageType } from '@nitrodevco/nitro-packets';

import { closeEcotronBox, ECOTRONBOX_OPENED_WIDGET, EcotronBoxOpenedData, openEcotronBox, takeEcotronBoxContents } from '../src/commands/room/roomEcotronBoxCommands';
import type { Send } from '../src/context/communication';
import { roomStore } from '../src/context/room';

const BOX = 8;

const PRIZE: PresentOpenedMessageType = {
    itemType: 's',
    classId: 1080,
    productCode: 'eco_table1',
    placedItemId: 80,
    placedItemType: 's',
    placedInRoom: false,
    petFigureString: '',
};

const sent: unknown[] = [];
const send = ((composer: unknown) => sent.push(composer)) as Send;

/** The box's card is up, as a double-click on it puts it up. */
const showBoxCard = () =>
    roomStore.getState().openRoomWidget({ type: RoomObjectWidgetRequestEvent.ECOTRONBOX, objectId: BOX, category: RoomObjectCategoryEnum.Floor, objectType: 'ecotron_box' });

/** `PresentOpened` arriving: what `registerRoomPresentHandlers` hands the box. */
const answer = (contents: PresentOpenedMessageType) => takeEcotronBoxContents(contents);

const opened = () => roomStore.getState().openWidgets[ECOTRONBOX_OPENED_WIDGET]?.data as EcotronBoxOpenedData | undefined;

afterEach(() => {
    sent.length = 0;
    closeEcotronBox();
});

void test('open sends the box to the server as a present open, once', () => {
    showBoxCard();

    openEcotronBox(send, BOX, 'ecotron_box');
    openEcotronBox(send, BOX, 'ecotron_box');

    assert.equal(sent.length, 1);
    assert.ok(sent[0] instanceof PresentOpenComposer);
    assert.deepEqual(sent[0].compose(), [ BOX ]);
    assert.deepEqual(opened(), { furniTypeName: 'ecotron_box' });
});

void test('the prize reaches the card after the box has left the room', () => {
    showBoxCard();
    openEcotronBox(send, BOX, 'matic_box');

    // The box's logic tearing down takes down everything aimed at it.
    roomStore.getState().closeRoomWidgetsForObject(BOX, RoomObjectCategoryEnum.Floor);
    answer(PRIZE);

    assert.equal(roomStore.getState().openWidgets[RoomObjectWidgetRequestEvent.ECOTRONBOX], undefined);
    assert.deepEqual(opened(), { furniTypeName: 'matic_box', contents: PRIZE });
});

void test('an answer nobody is waiting for is dropped', () => {
    showBoxCard();
    answer(PRIZE);

    assert.equal(opened(), undefined);
});

void test('close stops the wait, so a later answer shows nothing', () => {
    showBoxCard();
    openEcotronBox(send, BOX, 'ecotron_box');

    closeEcotronBox();
    answer(PRIZE);

    assert.equal(roomStore.getState().openWidgets[RoomObjectWidgetRequestEvent.ECOTRONBOX], undefined);
    assert.equal(opened(), undefined);
});
