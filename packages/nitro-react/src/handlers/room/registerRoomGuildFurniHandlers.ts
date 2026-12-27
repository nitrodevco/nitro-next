import { RoomObjectWidgetRequestEvent } from '@nitrodevco/nitro-api';
import { GuildFurniContextMenuInfoMessage } from '@nitrodevco/nitro-packets';

import { WebSocketConnection } from '#base/context/communication';
import { roomStore } from '#base/context/room';

import { on, subscribeAll } from '../packetSubscriptions';

/**
 * What guild furniture offers depends on the guild: whether you are a member and may read its forum.
 * Selecting the furni asks; this is the answer.
 */
export const registerRoomGuildFurniHandlers = ({ subscribe }: WebSocketConnection) => {
    const { updateRoomWidgetData } = roomStore.getState();

    return subscribeAll(subscribe, [
        on(GuildFurniContextMenuInfoMessage, (data) => {
            updateRoomWidgetData(RoomObjectWidgetRequestEvent.GUILD_FURNI_CONTEXT_MENU, data);
        }),
    ]);
};
