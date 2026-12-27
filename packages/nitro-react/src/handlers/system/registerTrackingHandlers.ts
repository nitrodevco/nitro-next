/**
 * The connection's tracking apart from the latency test (`registerLatencyHandlers`). What each does
 * is in `trackingCommands`.
 */
import { ChatMessage, RoomEntryInfoMessage } from '@nitrodevco/nitro-packets';

import { receivedChatWithTrackingId, startHabboTracking, trackLoginStep } from '#base/commands';
import { WebSocketConnection } from '#base/context/communication';

import { on, subscribeAll } from '../packetSubscriptions';

export const registerTrackingHandlers = ({ send, subscribe }: WebSocketConnection) => {
    let roomEntered = false;

    const unsubscribe = subscribeAll(subscribe, [
        on(RoomEntryInfoMessage, () => {
            if (roomEntered) return;

            trackLoginStep('client.init.room.enter');
            roomEntered = true;
        }),
        on(ChatMessage, data => receivedChatWithTrackingId(data.trackingId)),
    ]);

    const stop = startHabboTracking(send);

    return () => {
        stop();
        unsubscribe();
    };
};
