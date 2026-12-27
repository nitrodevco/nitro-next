import { PresentOpenedMessage } from '@nitrodevco/nitro-packets';

import { takeEcotronBoxContents } from '#base/commands';
import { WebSocketConnection } from '#base/context/communication';
import { roomStore } from '#base/context/room';
import { PRESENT_OPENED_WIDGET, PresentOpenedData } from '#base/utils';

import { on, subscribeAll } from '../packetSubscriptions';

/**
 * What was inside the gift. The widget takes the contents only while it waits for them (the open
 * button put the empty opened card up), so an answer nobody is waiting for is dropped, as in Flash.
 * A recycler prize box opens with the same packet.
 */
export const registerRoomPresentHandlers = ({ subscribe }: WebSocketConnection) => {
    const { mergeRoomWidgetData } = roomStore.getState();

    return subscribeAll(subscribe, [
        on(PresentOpenedMessage, (data) => {
            mergeRoomWidgetData<PresentOpenedData>(PRESENT_OPENED_WIDGET, { contents: data });
            takeEcotronBoxContents(data);
        }),
    ]);
};
