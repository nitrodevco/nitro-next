/**
 * The server's answer to whether the special items display's free claim was already taken. The store
 * ignores an answer for another claim, or one that arrives when nothing is being fetched, as Flash
 * does.
 */
import { HasClaimedProductResponseMessage } from '@nitrodevco/nitro-packets';

import { WebSocketConnection } from '#base/context/communication';
import { specialItemsStore } from '#base/context/special-items';

import { on, subscribeAll } from '../packetSubscriptions';

export const registerSpecialItemsHandlers = ({ subscribe }: WebSocketConnection) => {
    const { setClaimResponse } = specialItemsStore.getState();

    return subscribeAll(subscribe, [
        on(HasClaimedProductResponseMessage, data => setClaimResponse(data.claimId, data.hasClaimed)),
    ]);
};
