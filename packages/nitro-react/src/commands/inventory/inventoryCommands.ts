/** What the inventory's furni page does (`FurniModel`). Each sends its packet and writes `inventoryStore`. */
import { RoomEngineObjectPlacedEvent, RoomObjectCategoryEnum, RoomObjectPlacementSource, RoomObjectWidgetRequestEvent, RoomWidgetEnum } from '@nitrodevco/nitro-api';
import { RequestFurniInventoryComposer, RequestFurniInventoryWhenNotInRoomComposer, RequestRoomPropertySetComposer } from '@nitrodevco/nitro-packets';

import { Send } from '#base/context/communication';
import { findNextInventoryFurniToPlace, getInventoryFurniItemsForTrade, getInventoryFurniSelectedItem, getInventoryFurniTotalCount, getInventoryFurniUnlockedCount, getInventoryWallItemById, getSelectedFurniGroup, INVENTORY_FURNI_CATEGORY_POST_IT, INVENTORY_FURNI_CATEGORY_POSTER, INVENTORY_RECYCLER_STATE_ACTIVE, INVENTORY_TRADE_MAX_ITEMS, InventoryFurniItem, inventoryStore, isRoomLayoutCategory } from '#base/context/inventory';
import { getRoom, roomStore } from '#base/context/room';
import { systemStore } from '#base/context/system';
import { wiredTradingStore } from '#base/context/wired-trading';
import { getFurnitureData } from '#base/utils';

import { cancelRoomObjectInsert, initializeRoomObjectInsert } from '../catalog/catalogPlacementCommands';
import { requestAddItemsToWiredTrade } from '../wired-trading/wiredTradingCommands';
import { offerSelectedFurniToUserTrade, showTooManyTradeItemsAlert } from './inventoryTradingCommands';

/** A different packet is sent outside a room. */
export const requestFurniInventory = (send: Send) => send(getRoom() ? new RequestFurniInventoryComposer({}) : new RequestFurniInventoryWhenNotInRoomComposer({}));

/** Asks for the list unless the one held is current. */
export const checkFurniInventoryInitialization = (send: Send) => {
    if (inventoryStore.getState().furniCategoryInitialized) return;

    requestFurniInventory(send);
};

/**
 * The user's own room item ids held by the running trade: the user-to-user trade's, else the wired
 * trade's, else none.
 */
const getOwnItemRefsInTrade = (): number[] => {
    const { tradingActive, tradingOwnUser } = inventoryStore.getState();

    if (tradingActive) return tradingOwnUser.groups.flatMap(group => group.items.map(item => item.ref));

    const { tradeRunning, tradeItems } = wiredTradingStore.getState();

    if (!tradeRunning || !tradeItems) return [];

    return tradeItems.firstUserItemArray.map(item => item.roomItemId);
};

/**
 * Locks the items in the running trade, the recycler and the offer being made, and unlocks the rest.
 * As in Flash, the recycler's list is of strip ids while the locks compare room item ids.
 */
export const updateInventoryFurniLocks = () => {
    const { recyclerItemIds, marketplaceOfferItems, updateFurniLocks } = inventoryStore.getState();

    updateFurniLocks([ ...getOwnItemRefsInTrade(), ...(recyclerItemIds ?? []), ...(marketplaceOfferItems ?? []).map(item => item.ref) ]);
};

/** Used when the trade sub page goes. */
export const removeAllInventoryFurniLocks = () => inventoryStore.getState().updateFurniLocks([]);

/**
 * Offers up to `count` unlocked tradeable items of the selected group to the running trade; over
 * 1500 of the user's items in it is an alert instead. Returns the value for the amount field: the
 * number offered, 1 after the alert or with no trade running, or undefined to leave the field
 * (nothing selected or to offer).
 */
export const offerSelectedFurniToTrade = (send: Send, count: number): number | undefined => {
    const group = getSelectedFurniGroup(inventoryStore.getState());

    if (!group) return undefined;

    const items = getInventoryFurniItemsForTrade(group, count);

    if (!items.length) return undefined;

    // The user-to-user trade takes precedence.
    if (inventoryStore.getState().tradingActive) return offerSelectedFurniToUserTrade(send, count);

    if (!wiredTradingStore.getState().tradeRunning) return 1;

    const itemIds = items.map(item => item.id);

    if ((getOwnItemRefsInTrade().length + itemIds.length) > INVENTORY_TRADE_MAX_ITEMS) {
        showTooManyTradeItemsAlert();

        return 1;
    }

    requestAddItemsToWiredTrade(send, itemIds);

    return itemIds.length;
};

/** The item's type, read as a wall item, is an external image. */
const isExternalImageItem = (item: InventoryFurniItem): boolean => !!getFurnitureData(systemStore.getState(), item.typeId, true)?.isExternalImage;

/**
 * A poster carries its poster id as instance data and an external image its picture's data, both
 * without stuff data; others carry `extra` and stuff data. The window stays open while the recycler
 * runs, as the item may be on its way to a recycler slot.
 */
const requestSelectedFurniToMover = (item: InventoryFurniItem): boolean => {
    const category = item.isWallItem ? RoomObjectCategoryEnum.Wall : RoomObjectCategoryEnum.Floor;
    const started = ((item.category === INVENTORY_FURNI_CATEGORY_POSTER) || isExternalImageItem(item))
        ? initializeRoomObjectInsert(RoomObjectPlacementSource.INVENTORY, item.id, category, item.typeId, item.stuffData.getLegacyString())
        : initializeRoomObjectInsert(RoomObjectPlacementSource.INVENTORY, item.id, category, item.typeId, String(item.extra), item.stuffData);

    if (started) hideInventoryForPlacement(item.id, inventoryStore.getState().recyclerState === INVENTORY_RECYCLER_STATE_ACTIVE);

    return started;
};

/** Releasing a thumb without dragging off it cancels the placement, so nothing waits for `REOE_PLACED`. */
export const cancelInventoryFurniInMover = () => {
    cancelRoomObjectInsert();
    returnInventoryAfterPlacement();
};

/**
 * The window covers the room the ghost is dropped into, so placement hides it and marks the mover as
 * ours.
 */
export const hideInventoryForPlacement = (furniItemId: number = -1, keepWindow: boolean = false) => {
    inventoryStore.getState().setInventoryMoverItemId(furniItemId);
    inventoryStore.getState().setInventoryMoverRequested(true);

    if (!keepWindow) systemStore.getState().hideWindow('inventory');
};

/** Brings the window back, only if the inventory started the placement: the catalogue restores its own. */
export const returnInventoryAfterPlacement = () => {
    const { inventoryMoverRequested, setInventoryMoverRequested, setInventoryMoverItemId } = inventoryStore.getState();

    if (!inventoryMoverRequested) return;

    setInventoryMoverRequested(false);
    setInventoryMoverItemId(-1);
    systemStore.getState().showWindow('inventory');
};

/**
 * What happens after a drop:
 * - not placed (dropped where it does not fit): the window comes back and the ghost is cancelled;
 * - placed: the next furni of the stack goes into the mover at once, and the window comes back only
 *   when the stack is used up;
 * - something else was placed: nothing.
 *
 * A pet or bot started by its own page (no furni id) just brings the window back.
 */
export const onInventoryObjectPlaced = (event: RoomEngineObjectPlacedEvent) => {
    const { inventoryMoverRequested, inventoryMoverItemId, setInventoryMoverRequested, setInventoryMoverItemId } = inventoryStore.getState();

    if (!inventoryMoverRequested) return;

    if (inventoryMoverItemId < 0) {
        returnInventoryAfterPlacement();

        return;
    }

    setInventoryMoverRequested(false);
    setInventoryMoverItemId(-1);

    if (!event.placedInRoom) {
        systemStore.getState().showWindow('inventory');
        cancelRoomObjectInsert();

        return;
    }

    if (!(event.placedOnFloor || event.placedOnWall) || (Math.abs(event.objectId) !== inventoryMoverItemId)) return;

    attemptPlaceNextFurni(inventoryMoverItemId);
};

/**
 * Places the stack from its last item down (a post-it group its first sheet while more than one is
 * left). When there is no next item or it cannot be placed, the window comes back and the mover is
 * cleared.
 */
const attemptPlaceNextFurni = (placedItemId: number) => {
    const group = getSelectedFurniGroup(inventoryStore.getState());

    if (!group) return;

    const next = (group.category === INVENTORY_FURNI_CATEGORY_POST_IT)
        ? ((getInventoryFurniTotalCount(group) > 1) ? group.items[0] : undefined)
        : findNextInventoryFurniToPlace(group, placedItemId);

    const started = !!next && !(next.isRented && (next.flatId > -1)) && requestSelectedFurniToMover(next);

    if (started) return;

    cancelRoomObjectInsert();
    systemStore.getState().showWindow('inventory');
};

/**
 * Room papers are applied by asking the server (`RequestRoomPropertySet`); everything else starts a
 * placement. A double click (`isDoubleClick`) only places furni. Nothing happens for an empty
 * selection, a group with every item locked in a trade, or a rented item already standing in a room.
 */
export const requestSelectedFurniPlacement = (send: Send, isDoubleClick: boolean = false): boolean => {
    const { furniSelectedItemIndex } = inventoryStore.getState();
    const group = getSelectedFurniGroup(inventoryStore.getState());

    if (!group || (getInventoryFurniUnlockedCount(group) === 0)) return false;

    const item = getInventoryFurniSelectedItem(group, furniSelectedItemIndex);

    if (!item) return false;

    if (item.isRented && (item.flatId > -1)) return false;

    if (isRoomLayoutCategory(item.category)) {
        if (isDoubleClick) return false;

        send(new RequestRoomPropertySetComposer({ itemId: item.id }));

        return true;
    }

    return requestSelectedFurniToMover(item);
};

/** What the pet product menu is handed. */
export interface InventoryPetProductRequest {
    /** The item's `ref`, sent as the product. */
    inventoryStripId: number;
    furnitureTypeId: number;
}

/** What the external image view is handed: the strip id of the wall item to show. */
export interface InventoryExternalImageRequest {
    inventoryItemId: number;
}

/**
 * Two room widgets take this while a room is open: the pet product menu (needs the type's floor
 * furniture data) and the external image view (needs the strip id; `use_btn` passes none, -1).
 */
export const showInventoryUseProductSelection = (ref: number, typeId: number, itemId: number = -1) => {
    if (!getRoom()) return;

    const { openRoomWidget, updateRoomWidgetData } = roomStore.getState();

    if (getFurnitureData(systemStore.getState(), typeId, false)) {
        const request: InventoryPetProductRequest = { inventoryStripId: ref, furnitureTypeId: typeId };

        openRoomWidget({ type: RoomObjectWidgetRequestEvent.PET_PRODUCT_MENU, objectId: -1, category: RoomObjectCategoryEnum.Floor, objectType: '' });
        updateRoomWidgetData(RoomObjectWidgetRequestEvent.PET_PRODUCT_MENU, request);
    }

    if (getInventoryWallItemById(inventoryStore.getState().furniGroups, itemId)) {
        const request: InventoryExternalImageRequest = { inventoryItemId: itemId };

        openRoomWidget({ type: RoomWidgetEnum.EXTERNAL_IMAGE, objectId: -1, category: RoomObjectCategoryEnum.Wall, objectType: '' });
        updateRoomWidgetData(RoomWidgetEnum.EXTERNAL_IMAGE, request);
    }
};
