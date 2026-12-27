/**
 * A recycler prize box's card (`EcotronBoxFurniWidget`). The box leaves the room as it opens, which
 * takes its card down but not the open: the card comes back with the prize when
 * `PresentOpenedMessage` answers, so the open lives under a key of its own,
 * `ECOTRONBOX_OPENED_WIDGET`.
 */
import { RoomObjectCategoryEnum, RoomObjectWidgetRequestEvent } from '@nitrodevco/nitro-api';
import { PresentOpenComposer, PresentOpenedMessageType } from '@nitrodevco/nitro-packets';

import type { Send } from '#base/context/communication';
import { roomStore } from '#base/context/room';

/** The key a prize box's open lives under, from its open button to the card's close. */
export const ECOTRONBOX_OPENED_WIDGET = 'ECOTRONBOX_OPENED';

/** What the open is handed when it is sent, then what came out. */
export interface EcotronBoxOpenedData {
    /** Kept from the box: it picks the card the prize is shown on. */
    furniTypeName: string;
    /** Nothing until the server has answered the open. */
    contents?: PresentOpenedMessageType;
}

/**
 * Sends the open once only, as the gift's `PresentOpen`. The card stays as it is until the box
 * leaves the room. Whether the player may open it at all (`controller`) is the caller's to check.
 */
export const openEcotronBox = (send: Send, objectId: number, furniTypeName: string) => {
    const { openWidgets, openRoomWidget, updateRoomWidgetData } = roomStore.getState();

    if (openWidgets[ECOTRONBOX_OPENED_WIDGET]) return;

    openRoomWidget({ type: ECOTRONBOX_OPENED_WIDGET, objectId: -1, category: RoomObjectCategoryEnum.Floor, objectType: '' });
    updateRoomWidgetData(ECOTRONBOX_OPENED_WIDGET, { furniTypeName } satisfies EcotronBoxOpenedData);

    send(new PresentOpenComposer({ objectId }));
};

/** What a `PresentOpenedMessage` says came out, taken only while an open waits. */
export const takeEcotronBoxContents = (contents: PresentOpenedMessageType) =>
    roomStore.getState().mergeRoomWidgetData<EcotronBoxOpenedData>(ECOTRONBOX_OPENED_WIDGET, { contents });

/** The card goes, and an open still waiting stops waiting. */
export const closeEcotronBox = () => {
    const { closeRoomWidget } = roomStore.getState();

    closeRoomWidget(RoomObjectWidgetRequestEvent.ECOTRONBOX);
    closeRoomWidget(ECOTRONBOX_OPENED_WIDGET);
};
