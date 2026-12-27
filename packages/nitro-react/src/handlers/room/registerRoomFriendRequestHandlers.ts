import { NewFriendRequestMessage } from '@nitrodevco/nitro-packets';

import { WebSocketConnection } from '#base/context/communication';
import { roomStore } from '#base/context/room';

import { on, subscribeAll } from '../packetSubscriptions';

/**
 * A friend request from someone standing in your room also pops up over them. The messenger handler
 * adds it to the friend list; this only adds the bubble.
 */
export const registerRoomFriendRequestHandlers = ({ subscribe }: WebSocketConnection) => {
    const { addRoomFriendRequest } = roomStore.getState();

    return subscribeAll(subscribe, [
        on(NewFriendRequestMessage, (data) => {
            addRoomFriendRequest(data.request.playerId, data.request.name);
        }),
    ]);
};
