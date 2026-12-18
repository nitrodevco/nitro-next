/**
 * A recycler prize box's card - `EcotronBoxFurniWidget` with `FurnitureEcotronBoxWidgetHandler`.
 * The box's card is its widget request (`RoomObjectWidgetRequestEvent.ECOTRONBOX`). The box leaves
 * the room as it opens, which takes that card down (`onRoomObjectRemoved`) but not the open
 * (`§_-B28§`): the card comes back with the prize when `PresentOpenedMessage` answers it
 * (`RWEBDUE_CONTENTS`), so the open lives under a key of its own, `ECOTRONBOX_OPENED_WIDGET`.
 */
import { RoomObjectCategoryEnum, RoomObjectWidgetRequestEvent } from '@nitrodevco/nitro-api';
import { PresentOpenComposer, PresentOpenedMessageType } from '@nitrodevco/nitro-packets';

import type { Send } from '#base/context/communication';
import { roomStore } from '#base/context/room';

/** The key a prize box's open lives under, from its open button to the card's close. */
export const ECOTRONBOX_OPENED_WIDGET = 'ECOTRONBOX_OPENED';

/** What the open is handed when it is sent, then what came out. */
export interface EcotronBoxOpenedData {
    /** `_furniTypeName`, kept from the box: it picks the card the prize is shown on. */
    furniTypeName: string;
    /** Nothing until the server has answered the open. */
    contents?: PresentOpenedMessageType;
}

/**
 * `sendOpen`: once only (`§_-B28§`), then `RWEBOM_OPEN_ECOTRONBOX`, which the handler sends as the
 * gift's `PresentOpen` (`sendPresentOpenMessage`). The card stays as it is until the box leaves the
 * room. Whether the player may open it at all (`controller`) is the caller's to check.
 */
export const openEcotronBox = (send: Send, objectId: number, furniTypeName: string) => {
    const { openWidgets, openRoomWidget, updateRoomWidgetData } = roomStore.getState();

    if (openWidgets[ECOTRONBOX_OPENED_WIDGET]) return;

    openRoomWidget({ type: ECOTRONBOX_OPENED_WIDGET, objectId: -1, category: RoomObjectCategoryEnum.Floor, objectType: '' });
    updateRoomWidgetData(ECOTRONBOX_OPENED_WIDGET, { furniTypeName } satisfies EcotronBoxOpenedData);

    send(new PresentOpenComposer({ objectId }));
};

/**
 * `RWEBDUE_CONTENTS`: what a `PresentOpenedMessage` says came out, taken only while an open waits
 * (`if(!§_-B28§) return`) - merging into a widget that is not open does nothing.
 */
export const takeEcotronBoxContents = (contents: PresentOpenedMessageType) =>
    roomStore.getState().mergeRoomWidgetData<EcotronBoxOpenedData>(ECOTRONBOX_OPENED_WIDGET, { contents });

/** `ecotronbox_card_btn_close`: the card goes, and an open still waiting stops waiting (`§_-B28§ = false`). */
export const closeEcotronBox = () => {
    const { closeRoomWidget } = roomStore.getState();

    closeRoomWidget(RoomObjectWidgetRequestEvent.ECOTRONBOX);
    closeRoomWidget(ECOTRONBOX_OPENED_WIDGET);
};
