/**
 * The unseen item tracker's packet: every category's ids are added to what is tracked, and the furni
 * grid's marks and order refreshed. The other marks and counts are read from the store, so they
 * follow on their own.
 *
 * Flash refreshes the furni only once the inventory has been opened; before that the grid here holds
 * nothing to mark unless a trade loaded it, and marking it then is what the next open would do
 * anyway.
 */
import { UnseenItemsMessage } from '@nitrodevco/nitro-packets';

import { WebSocketConnection } from '#base/context/communication';
import { inventoryStore } from '#base/context/inventory';

import { on, subscribeAll } from '../packetSubscriptions';

export const registerInventoryUnseenHandlers = ({ subscribe }: WebSocketConnection) => {
    const { addUnseenItems, updateFurniUnseenThumbs } = inventoryStore.getState();

    return subscribeAll(subscribe, [
        on(UnseenItemsMessage, (data) => {
            for (const [ category, ids ] of data.items) addUnseenItems(category, ids);

            updateFurniUnseenThumbs();
        }),
    ]);
};
