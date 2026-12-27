/**
 * What the collectibles hub hears from the inventory and the purse; not a packet listener.
 *
 * - The `furni` inventory initialized: the minting tab stops waiting for the furni list.
 * - Furni added or removed: the minting grid recounts its amounts.
 * - Emerald and silver balances: the header reads the purse itself; the transfer tab rechecks
 *   whether the fee is covered.
 */
import { onCollectiblesInventoryChanged, onCollectiblesInventoryInitialized, updateTransferButtonState } from '#base/commands';
import { collectiblesStore } from '#base/context/collectibles';
import { WebSocketConnection } from '#base/context/communication';
import { inventoryStore } from '#base/context/inventory';
import { userStore } from '#base/context/user';

export const bridgeCollectiblesInventoryAndPurse = ({ send }: WebSocketConnection) => {
    const unsubscribeInventory = inventoryStore.subscribe((state, previous) => {
        if (state.furniCategoryInitialized && !previous.furniCategoryInitialized) onCollectiblesInventoryInitialized(send);

        if (state.furniGroups !== previous.furniGroups) onCollectiblesInventoryChanged(send);
    });

    const unsubscribePurse = userStore.subscribe((state, previous) => {
        if ((state.silver === previous.silver) && (state.emeralds === previous.emeralds)) return;

        if (collectiblesStore.getState().hubCreated) updateTransferButtonState();
    });

    return () => {
        unsubscribeInventory();
        unsubscribePurse();
    };
};
