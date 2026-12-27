import { CraftableProductsMessage, CraftingRecipeMessage, CraftingRecipesAvailableMessage, CraftingResultMessage, FurniListInvalidateEventMessage } from '@nitrodevco/nitro-packets';

import { onCraftableProducts, onCraftingFurniListInvalidate, onCraftingFurniListParsed, onCraftingRecipe, onCraftingRecipesAvailable, onCraftingResult } from '#base/commands';
import { WebSocketConnection } from '#base/context/communication';
import { inventoryStore } from '#base/context/inventory';

import { on, subscribeAll } from '../packetSubscriptions';

/**
 * The crafting table's answers, plus the inventory invalidation a craft waits for and the furni list
 * arriving, which the products wait for when the table opened before it.
 */
export const registerRoomCraftingHandlers = ({ send, subscribe }: WebSocketConnection) => {
    const unsubscribePackets = subscribeAll(subscribe, [
        on(CraftableProductsMessage, data => onCraftableProducts(data.recipeProductItems, data.usableInventoryFurniClasses)),
        on(CraftingRecipeMessage, data => onCraftingRecipe(data.ingredients)),
        on(CraftingRecipesAvailableMessage, data => onCraftingRecipesAvailable(data.count, data.recipeComplete)),
        on(CraftingResultMessage, data => onCraftingResult(data.success, data.productData?.furnitureClassName ?? '')),
        on(FurniListInvalidateEventMessage, () => onCraftingFurniListInvalidate(send)),
    ]);

    const unsubscribeInventory = inventoryStore.subscribe((state, previous) => {
        if (state.furniCategoryInitialized && !previous.furniCategoryInitialized) onCraftingFurniListParsed(send);
    });

    return () => {
        unsubscribePackets();
        unsubscribeInventory();
    };
};
