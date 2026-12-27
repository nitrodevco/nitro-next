/**
 * A friend notification about a friend the bar holds shows as a token on their tab, only while
 * `friendbar.notifications.enabled`.
 *
 * Not carried: Flash's notifications for console messages and room invites, which leave nothing to
 * see.
 */
import { FriendNotificationMessage } from '@nitrodevco/nitro-packets';

import { WebSocketConnection } from '#base/context/communication';
import { configBoolean } from '#base/context/system';
import { userStore } from '#base/context/user';

import { on, subscribeAll } from '../packetSubscriptions';

export const registerFriendBarHandlers = ({ subscribe }: WebSocketConnection) => {
    const { addFriendBarNotification } = userStore.getState();

    return subscribeAll(subscribe, [
        on(FriendNotificationMessage, (data) => {
            if (!configBoolean('friendbar.notifications.enabled')) return;

            addFriendBarNotification(data.playerId, Number(data.typeCode), data.message);
        }),
    ]);
};
