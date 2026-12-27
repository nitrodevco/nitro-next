/**
 * The recycler (`RecyclerLogic`, over `recyclerStore`) and the inventory's side of it
 * (`RecyclerModel`, over the inventory store).
 *
 * Flash's visualization updates are the widget re-rendering from the store; only the guards around
 * them remain (`recyclerVisualization`: a widget is registered and not disposed). A private room
 * session here just means being in a room, as every room session is a private room.
 */
import { RoomObjectOperationType } from '@nitrodevco/nitro-api';
import { GetRecyclerPrizesComposer, GetRecyclerStatusComposer, IPrizeLevelMessageData, RecycleItemsComposer } from '@nitrodevco/nitro-packets';

import { Send } from '#base/context/communication';
import { getSelectedFurniGroup, INVENTORY_RECYCLER_STATE_ACTIVE, INVENTORY_RECYCLER_STATE_READY, inventoryStore, isInventoryFurniGroupWallItem, peekInventoryFurni } from '#base/context/inventory';
import {
    RECYCLER_STATUS_OFF,
    RECYCLER_STATUS_READY,
    RECYCLER_STATUS_WAITING_FOR_SERVER,
    RECYCLER_SYSTEM_STATUS_CLOSED,
    RECYCLER_SYSTEM_STATUS_TIMEOUT,
    RecyclerPrizeLevel,
    RecyclerSlotItem,
    recyclerStore,
} from '#base/context/recycler';
import { getRoom, roomStore } from '#base/context/room';
import { configInteger, systemStore } from '#base/context/system';
import { userStore } from '#base/context/user';
import { wiredTradingStore } from '#base/context/wired-trading';
import { getFurnitureDataForProductType } from '#base/utils';

import { cancelRoomObjectInsert } from './catalogPlacementCommands';

/** The furni categories of a slot: floor and wall. */
export const RECYCLER_SLOT_CATEGORY_FLOOR = 10;
export const RECYCLER_SLOT_CATEGORY_WALL = 20;

/** 1 is success. */
const FINISHED_STATUS_FAILURE = 2;

export const getRecyclerNumberOfSlots = () => configInteger('recycler.number_of_slots', 5);

export const getRecyclerDucketCost = () => configInteger('recycler.ducket_cost', 0);

/** In seconds. */
export const getRecyclerTimeout = () => configInteger('recycler.timeout_seconds', 10);

const alert = (message: string) => {
    const { getLocalizationValue, showAlert } = systemStore.getState();

    showAlert(getLocalizationValue('generic.alert.title'), getLocalizationValue(message));
};

const statusActive = () => (recyclerStore.getState().recyclerLocalStatus !== RECYCLER_STATUS_OFF);

const systemActive = () => (recyclerStore.getState().recyclerSystemStatus !== RECYCLER_SYSTEM_STATUS_CLOSED);

const isReady = () => (statusActive() && systemActive() && (recyclerStore.getState().recyclerLocalStatus === RECYCLER_STATUS_READY));

export const isRecyclerRoomSessionActive = () => !!getRoom();

/** The user trade or the wired trade, whichever is running. */
const isTradingActive = () => inventoryStore.getState().tradingActive || wiredTradingStore.getState().tradeRunning;

// The inventory's `RecyclerModel`.

/** The thumbs show the recycle mark, and the item list starts empty. */
const startInventoryRecycler = () => {
    const { setRecyclerState, setRecyclerItemIds } = inventoryStore.getState();

    setRecyclerState(INVENTORY_RECYCLER_STATE_ACTIVE);
    setRecyclerItemIds([]);
};

/** Unlocks every item it locked. Nothing happens while it holds no list. */
const stopInventoryRecycler = () => {
    const { recyclerItemIds, setRecyclerState, setRecyclerItemIds, setFurniItemLocks } = inventoryStore.getState();

    if (!recyclerItemIds) return;

    setRecyclerState(INVENTORY_RECYCLER_STATE_READY);
    setFurniItemLocks(recyclerItemIds, false);
    setRecyclerItemIds(undefined);
};

export const setupInventoryForRecycler = (active: boolean) => {
    if (active) startInventoryRecycler();
    else stopInventoryRecycler();
};

/** Locks and keeps the first unlocked recyclable item of the selected group. 0 when there is none. */
const lockSelectedFurniToRecycler = (): number => {
    const { recyclerItemIds, setRecyclerItemIds, setFurniItemLocks } = inventoryStore.getState();

    if (!recyclerItemIds) return 0;

    const group = getSelectedFurniGroup(inventoryStore.getState());
    const item = group?.items.find(groupItem => !groupItem.locked && groupItem.recyclable);

    if (!item) return 0;

    setFurniItemLocks([ item.id ], true);

    if (!recyclerItemIds.includes(item.id)) setRecyclerItemIds([ ...recyclerItemIds, item.id ]);

    return item.id;
};

/** True when the item may leave its slot. */
const returnInventoryFurniFromRecycler = (itemId: number): boolean => {
    const { recyclerItemIds, setRecyclerItemIds, setFurniItemLocks } = inventoryStore.getState();

    if (!recyclerItemIds) return true;

    if (!recyclerItemIds.includes(itemId)) return false;

    setFurniItemLocks([ itemId ], false);
    setRecyclerItemIds(recyclerItemIds.filter(id => id !== itemId));

    return true;
};

// `RecyclerLogic`.

/** A time still ahead puts the recycler into its cool down. */
export const setRecyclerNextAllowedTimestamp = (timestamp: number) => {
    const { setRecyclerNextAllowedAt, setRecyclerSystemStatus } = recyclerStore.getState();

    setRecyclerNextAllowedAt(timestamp);

    if (timestamp > performance.now()) setRecyclerSystemStatus(RECYCLER_SYSTEM_STATUS_TIMEOUT);
};

/** A ready recycler outside a room says it needs one. */
const verifyRoomSessionStatus = () => {
    if (!isRecyclerRoomSessionActive() && isReady()) alert('recycler.alert.privateroom');
};

/** Waits for the server with empty slots and asks for the status. */
export const initRecycler = (send: Send) => {
    const { setRecyclerLocalStatus, setRecyclerSlots, setRecyclerVisualization } = recyclerStore.getState();

    setRecyclerLocalStatus(RECYCLER_STATUS_WAITING_FOR_SERVER);
    setRecyclerSlots(new Array<RecyclerSlotItem | null>(getRecyclerNumberOfSlots()).fill(null));
    setRecyclerVisualization(true);

    send(new GetRecyclerStatusComposer({}));
};

/** Every slotted item goes back to the inventory. */
const releaseAllRecyclerSlots = () => {
    if (!isReady()) return;

    for (const slot of recyclerStore.getState().recyclerSlots) {
        if (slot) returnInventoryFurniFromRecycler(slot.id);
    }

    recyclerStore.getState().setRecyclerSlots(recyclerStore.getState().recyclerSlots.map(() => null));
};

/**
 * Stops the inventory recycling, empties the slots and turns the recycler off; runs when the widget
 * goes or the catalogue closes on the recycler page.
 */
export const cancelRecycler = () => {
    setupInventoryForRecycler(false);
    releaseAllRecyclerSlots();

    const { setRecyclerLocalStatus, setRecyclerVisualization } = recyclerStore.getState();

    setRecyclerLocalStatus(RECYCLER_STATUS_OFF);
    setRecyclerVisualization(false);
};

/** Only if the inventory lets it. */
const releaseRecyclerSlot = (slotId: number) => {
    if (!isReady()) return;

    const slots = recyclerStore.getState().recyclerSlots;
    const slot = slots[slotId];

    if (!slot) return;

    if (!returnInventoryFurniFromRecycler(slot.id)) return;

    recyclerStore.getState().setRecyclerSlots(slots.map((held, index) => ((index === slotId) ? null : held)));
};

/** Releases every slot; also runs as the inventory changes page. */
export const emptyRecycler = () => {
    for (let slotId = 0; slotId < getRecyclerNumberOfSlots(); slotId++) releaseRecyclerSlot(slotId);
};

/**
 * A closed recycler only redraws; otherwise it is ready, and with a widget up the inventory starts
 * recycling.
 */
export const setRecyclerSystemStatus = (status: number, timeoutSeconds: number) => {
    const { setRecyclerSystemStatus: setSystemStatus, setRecyclerLocalStatus } = recyclerStore.getState();

    setSystemStatus(status);
    setRecyclerNextAllowedTimestamp(performance.now() + (timeoutSeconds * 1000));

    if (!systemActive()) return;

    setRecyclerLocalStatus(RECYCLER_STATUS_READY);

    if (!recyclerStore.getState().recyclerVisualization) return;

    setupInventoryForRecycler(recyclerStore.getState().recyclerSystemStatus !== RECYCLER_SYSTEM_STATUS_CLOSED);
    verifyRoomSessionStatus();
};

/** Ready again; a failure says the recycler is closed. The slots are released either way. */
export const setRecyclerFinished = (status: number) => {
    if (!statusActive()) return;

    recyclerStore.getState().setRecyclerLocalStatus(RECYCLER_STATUS_READY);

    if (!systemActive()) return;

    if (status === FINISHED_STATUS_FAILURE) alert('recycler.info.closed');

    releaseAllRecyclerSlots();
};

/**
 * The named slot (whose item goes back first), or with `findNewSlotId` the first free one. No
 * recyclable item left in the selection alerts "not recyclable". As in Flash, what goes in is
 * whatever is locked from the selection; `category`, `typeId` and `xxxExtra` only describe it.
 */
export const placeObjectAtRecyclerSlot = (slotId: number, category: number, typeId: number, xxxExtra: string, findNewSlotId: boolean = false) => {
    if (!isReady()) return;

    let targetSlot = slotId;
    const slots = recyclerStore.getState().recyclerSlots;

    if (!findNewSlotId) {
        if (slots[targetSlot]) releaseRecyclerSlot(targetSlot);
    } else if (slots.length > 0) {
        const free = slots.findIndex(slot => !slot);

        if (free === -1) return;

        targetSlot = free;
    }

    const itemId = lockSelectedFurniToRecycler();

    if (itemId === 0) {
        alert('recycler.alert.non.recyclable');

        return;
    }

    const next = recyclerStore.getState().recyclerSlots.slice();

    next[targetSlot] = { id: itemId, category, typeId, xxxExtra };

    recyclerStore.getState().setRecyclerSlots(next);
};

/**
 * The item being brought from the inventory goes into the slot it is let go over; with none, the
 * slot's own item goes back. A room item being moved is an alert.
 */
export const releaseOverRecyclerSlot = (slotId: number) => {
    const { selectedObject } = roomStore.getState();

    if (selectedObject) {
        if (selectedObject.operation !== RoomObjectOperationType.OBJECT_PLACE) {
            alert('catalog.alert.recycler.inventory');

            return;
        }

        placeObjectAtRecyclerSlot(slotId, selectedObject.category, selectedObject.typeId, selectedObject.instanceData);
    } else {
        releaseRecyclerSlot(slotId);
    }

    cancelRoomObjectInsert();
};

/** Every slot holds an item. */
const isRecyclerPoolFull = () => {
    const slots = recyclerStore.getState().recyclerSlots;

    return (slots.length >= getRecyclerNumberOfSlots()) && slots.every(slot => !!slot);
};

/**
 * The only place that alerts about a running trade. Flash's button update asks it too and so alerts
 * on every redraw during a trade; the widget reads `isRecyclerReadyToRecycle` (`context/recycler`),
 * which does not alert.
 */
const isReadyToRecycle = () => {
    if (!isReady() || !isRecyclerRoomSessionActive()) return false;

    if (isTradingActive()) {
        alert('recycler.alert.trading');

        return false;
    }

    return isRecyclerPoolFull();
};

/** Sends the slotted items and waits for the answer. */
export const executeRecycler = (send: Send) => {
    if (!isReadyToRecycle()) return;

    recyclerStore.getState().setRecyclerLocalStatus(RECYCLER_STATUS_WAITING_FOR_SERVER);

    const itemIds: number[] = [];

    for (const slot of recyclerStore.getState().recyclerSlots) {
        if (!slot) return;

        itemIds.push(slot.id);
    }

    send(new RecycleItemsComposer({ itemIds }));
};

/** Duckets are activity point type 0. */
export const hasEnoughDucketsForRecycler = () => ((userStore.getState().activityPoints[0] ?? 0) >= getRecyclerDucketCost());

/** Leaving the room empties the slots. */
export const setRecyclerRoomSessionEnded = () => {
    emptyRecycler();
    verifyRoomSessionStatus();
};

/** Each prize with its furni data. */
export const storeRecyclerPrizeTable = (levels: readonly IPrizeLevelMessageData[]) => {
    const lookup = systemStore.getState();
    const furniData = (type: string, id: number) => getFurnitureDataForProductType(lookup, type, id);

    const prizes: RecyclerPrizeLevel[] = levels.map(level => ({
        prizeLevelId: level.prizeLevelId,
        probabilityDenominator: level.probabilityDenominator,
        prizes: level.prizes.map(prize => (prize.isDeal
            ? {
                    productItemType: 'deal',
                    productItemTypeId: -1,
                    furnitureData: undefined,
                    oddsLevelId: level.prizeLevelId,
                    isDeal: true,
                    subProducts: prize.subProducts,
                    furnitureDatas: prize.subProducts.map(product => furniData(product.productItemType, product.productItemTypeId)),
                }
            : {
                    productItemType: prize.productItemType,
                    productItemTypeId: prize.productItemTypeId,
                    furnitureData: furniData(prize.productItemType, prize.productItemTypeId),
                    oddsLevelId: level.prizeLevelId,
                    isDeal: false,
                    subProducts: [],
                    furnitureDatas: [],
                })),
    }));

    recyclerStore.getState().setRecyclerPrizes(prizes);
};

/** With no table yet, asks for one; the prizes widget waits for the answer. */
export const requestRecyclerPrizeTable = (send: Send) => {
    if (recyclerStore.getState().recyclerPrizes) return;

    recyclerStore.getState().setRecyclerPrizesPending(true);

    send(new GetRecyclerPrizesComposer({}));
};

/**
 * The double click on an inventory item while the recycler runs: the selected group's last item goes
 * into the first free slot.
 */
export const recycleSelectedInventoryFurni = () => {
    const group = getSelectedFurniGroup(inventoryStore.getState());

    if (!group) return;

    const item = peekInventoryFurni(group);

    if (!item) return;

    placeObjectAtRecyclerSlot(-1, isInventoryFurniGroupWallItem(group) ? RECYCLER_SLOT_CATEGORY_WALL : RECYCLER_SLOT_CATEGORY_FLOOR, item.typeId, String(item.extra), true);
};
