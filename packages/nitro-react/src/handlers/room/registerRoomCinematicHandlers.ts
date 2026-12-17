import { WiredCinematicMessage } from '@nitrodevco/nitro-packets';

import { receiveCinematicOperations } from '#base/cinematic/cinematicSession';
import { WebSocketConnection } from '#base/context/communication';
import { inRoomStoreScope } from '#base/context/room';

import { on, subscribeAll } from '../packetSubscriptions';

/** Build 140's `UnknownClass_0e5e59.unk_d1b9d6`: what the room's wired do to the user's camera. A room drawn beside the user's own has none. */
export const registerRoomCinematicHandlers = ({ subscribe }: WebSocketConnection) => {
    return subscribeAll(subscribe, [
        on(WiredCinematicMessage, (data) => {
            if (!inRoomStoreScope()) receiveCinematicOperations(data);
        }),
    ]);
};
