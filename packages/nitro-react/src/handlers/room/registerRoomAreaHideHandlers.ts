import { IRoomWidgetRequest, RoomObjectWidgetRequestEvent } from '@nitrodevco/nitro-api';
import { AreaHideMessage } from '@nitrodevco/nitro-packets';

import { WebSocketConnection } from '#base/context/communication';
import { getRoom, roomStore } from '#base/context/room';

import { on, subscribeAll } from '../packetSubscriptions';

/** What the server has told an open area-hide dialog since it opened. */
export type AreaHideData = {
    /** Whether the furni is hiding its area right now. */
    isOn: boolean;
};

/**
 * An area-hide furni switched on or off. The furni itself shows nothing: what it hides is a hole in
 * the room's floor plane, so the news goes to the room rather than to the object.
 *
 * The areas in force when you enter arrive with the floor map, and `registerRoomMappingHandlers`
 * applies them.
 */
export const registerRoomAreaHideHandlers = ({ subscribe }: WebSocketConnection) => {
    const getRequest = () => roomStore.getState().openWidgets[RoomObjectWidgetRequestEvent.AREA_HIDE] as IRoomWidgetRequest<AreaHideData> | undefined;
    const { mergeRoomWidgetData } = roomStore.getState();

    return subscribeAll(subscribe, [
        on(AreaHideMessage, ({ areaHideMessageData: data }) => {
            const room = getRoom();

            if (!room) return;

            room.updateAreaHide(data.furniId, data.on, data.rootX, data.rootY, data.width, data.length, data.invert);

            // Whoever has this furni's dialog open sees the switch flip, whoever flipped it. The
            // furni's state sits on a room object model, which nothing re-reads on its own.
            if (getRequest()?.objectId === data.furniId) mergeRoomWidgetData<AreaHideData>(RoomObjectWidgetRequestEvent.AREA_HIDE, { isOn: data.on });
        }),
    ]);
};
