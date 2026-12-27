/**
 * The inventory's unseen item marks, on the side that tells the server (`UnseenItemTracker`).
 * - A category reset is sent only when it held anything.
 * - A reset-if-empty is sent only when the category holds nothing, which is how a removal that
 *   empties a category tells the server.
 * - A page is reset when the user switches away from it and when the window closes while it is
 *   showing.
 * - `FurniListRemove` resets the furni page whatever is showing, so picking up, placing or trading
 *   furni clears every "new" mark.
 */
import { ResetUnseenItemsComposer } from '@nitrodevco/nitro-packets';

import { Send } from '#base/context/communication';
import { inventoryStore, isUnseenItem, UnseenItemCategory } from '#base/context/inventory';
import { systemStore } from '#base/context/system';

/** The inventory window's frame id. */
const INVENTORY_FRAME_ID = 'inventory';

/** The inventory's pages whose unseen items a switch away resets; `furni_by_room` has none. */
export type InventoryUnseenPage = 'furni' | 'furni_by_room' | 'rentables' | 'pets' | 'badges' | 'collectibles' | 'bots';

/** The server is told only if the category held anything. */
export const resetInventoryUnseenCategory = (send: Send, category: number) => {
    if (inventoryStore.getState().resetUnseenCategory(category)) send(new ResetUnseenItemsComposer({ category }));
};

export const resetInventoryUnseenCategoryIfEmpty = (send: Send, category: number) => {
    if (inventoryStore.getState().resetUnseenCategoryIfEmpty(category)) send(new ResetUnseenItemsComposer({ category }));
};

/** True when the id was unseen. The server is not told. */
export const removeInventoryUnseenItem = (category: number, id: number): boolean => inventoryStore.getState().removeUnseenItem(category, id);

/**
 * The furni page is always `furni` here, because the rentables page is merged into it. The rented
 * furni it lists are seen here too, so category 2 is reset with category 1. Otherwise a rental would
 * hold the toolbar count above zero for good. A reset is only sent for a category that holds
 * something, so a hotel without rentals sends nothing more.
 */
export const resetInventoryFurniUnseenItems = (send: Send) => {
    resetInventoryUnseenCategory(send, UnseenItemCategory.OWNED_FURNI);
    resetInventoryUnseenCategory(send, UnseenItemCategory.RENTED_FURNI);
    inventoryStore.getState().resetFurniUnseenItems();
};

export const resetInventoryUnseenCounters = (send: Send, page: InventoryUnseenPage) => {
    switch (page) {
        case 'furni':
        case 'rentables':
            resetInventoryFurniUnseenItems(send);
            return;
        case 'pets':
            resetInventoryUnseenCategory(send, UnseenItemCategory.PET);
            return;
        case 'badges':
            // Nothing at all unless the inventory is the active window, the one last brought to the
            // front.
            if (systemStore.getState().topId !== INVENTORY_FRAME_ID) return;

            resetInventoryUnseenCategory(send, UnseenItemCategory.BADGE);
            inventoryStore.getState().resetBadgesUnseen();
            return;
        case 'collectibles':
            resetInventoryUnseenCategory(send, UnseenItemCategory.COLLECTIBLES);
            return;
        case 'bots':
            resetInventoryUnseenCategory(send, UnseenItemCategory.BOT);
    }
};

/**
 * Unmarks the item if a group holds the strip id, and tells the server once the category is empty.
 * True when it was unseen.
 */
export const removeInventoryUnseenFurniCounter = (send: Send, stripId: number): boolean => {
    const { furniGroups, unseenItems } = inventoryStore.getState();

    if (!furniGroups.some(group => group.items.some(item => item.id === stripId))) return false;

    if (!isUnseenItem(unseenItems, UnseenItemCategory.OWNED_FURNI, stripId) || !removeInventoryUnseenItem(UnseenItemCategory.OWNED_FURNI, stripId)) return false;

    resetInventoryUnseenCategoryIfEmpty(send, UnseenItemCategory.OWNED_FURNI);

    return true;
};

/** Unmarks an unseen pet, and tells the server once the pets' category is empty. True when it was unseen. */
export const removeInventoryUnseenPetCounter = (send: Send, petId: number): boolean => {
    if (!isUnseenItem(inventoryStore.getState().unseenItems, UnseenItemCategory.PET, petId) || !removeInventoryUnseenItem(UnseenItemCategory.PET, petId)) return false;

    resetInventoryUnseenCategoryIfEmpty(send, UnseenItemCategory.PET);

    return true;
};
