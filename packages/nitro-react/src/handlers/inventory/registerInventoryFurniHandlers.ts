/**
 * The inventory's furni list (`FurniModel`), and its wired trade locks.
 *
 * - The list comes in fragments, inserted once all are in.
 * - Removing an item the list held resets the furni page's unseen items, whichever page is showing;
 *   a multiple removal does it once.
 * - Once the list is in, rented items whose time has run out leave it (checked every 200 ms), the
 *   inventory open or not.
 * - An invalidated list is asked for again straight away while the inventory is open, otherwise when
 *   the furni page next opens.
 * - Every item added, from the full list or `FurniListAddOrUpdate`, is offered to the catalogue,
 *   which places the one bought for an offer dropped in the room. Turbo answers a purchase with
 *   `FurniListInvalidate`, so the placement happens when the list is asked for again.
 * - A wired trade locks its items; a cancelled or completed trade removes the locks. The user's own
 *   cancel is answered by `WiredTradeCancelled`, so that clears them too. These run after
 *   `registerWiredTradeHandlers`, which has stored the offer by then.
 */
import { FurniListAddOrUpdateEventMessage, FurniListEventMessage, FurniListInvalidateEventMessage, FurniListRemoveEventMessage, FurniListRemoveMultipleEventMessage, IFurniListAddOrUpdateFurni, PostItPlacedEventMessage, WiredTradeCancelledMessage, WiredTradeCompletedMessage, WiredTradeItemsUpdateMessage } from '@nitrodevco/nitro-packets';

import { itemAddedToInventory, removeAllInventoryFurniLocks, requestFurniInventory, resetInventoryFurniUnseenItems, updateInventoryFurniLocks } from '#base/commands';
import { WebSocketConnection } from '#base/context/communication';
import { inventoryStore } from '#base/context/inventory';
import { systemStore } from '#base/context/system';

import { createFragmentBuffer, mergeMapFragments } from '../fragmentBuffer';
import { on, subscribeAll } from '../packetSubscriptions';

type Fragment = Map<number, IFurniListAddOrUpdateFurni>;

/** Flash's 50 ms ticks add up to a check every 200 ms. */
const RENT_EXPIRY_CHECK_INTERVAL_MS = 200;

export const registerInventoryFurniHandlers = ({ send, subscribe }: WebSocketConnection) => {
    const { insertFurniture, addOrUpdateFurni, removeFurni, removeFurnis, removeExpiredRentedFurni, invalidateFurni, updatePostItCount } = inventoryStore.getState();
    let imageUpdateTimer: ReturnType<typeof setInterval> | undefined;
    const fragments = createFragmentBuffer<Fragment>(mergeMapFragments);

    const offerAddedToCatalog = (added: IFurniListAddOrUpdateFurni[]) => {
        for (const furni of added) itemAddedToInventory(send, furni.itemTypeId, furni.itemId);
    };

    const unsubscribe = subscribeAll(subscribe, [
        on(FurniListEventMessage, (data) => {
            const furni = fragments.add(data.furniFragment, data.totalFragments, data.fragmentNo);

            if (!furni) return;

            const added = insertFurniture(furni);

            imageUpdateTimer ??= setInterval(removeExpiredRentedFurni, RENT_EXPIRY_CHECK_INTERVAL_MS);
            // `insertFurniture` re-reads the locks when it added items; reading them again when it did not changes nothing.
            updateInventoryFurniLocks();
            offerAddedToCatalog(added);
        }),

        on(FurniListAddOrUpdateEventMessage, data => offerAddedToCatalog(addOrUpdateFurni(data.furni))),

        on(PostItPlacedEventMessage, data => updatePostItCount(data.id, data.itemsLeft)),

        on(FurniListRemoveEventMessage, (data) => {
            if (removeFurni(data.stripId)) resetInventoryFurniUnseenItems(send);
        }),

        on(FurniListRemoveMultipleEventMessage, (data) => {
            if (removeFurnis(data.stripIds)) resetInventoryFurniUnseenItems(send);
        }),

        on(FurniListInvalidateEventMessage, () => {
            invalidateFurni();

            if (systemStore.getState().visibleWindows.inventory) requestFurniInventory(send);
        }),

        on(WiredTradeItemsUpdateMessage, () => updateInventoryFurniLocks()),

        on(WiredTradeCancelledMessage, () => removeAllInventoryFurniLocks()),

        on(WiredTradeCompletedMessage, () => removeAllInventoryFurniLocks()),
    ]);

    return () => {
        unsubscribe();
        clearInterval(imageUpdateTimer);
    };
};
