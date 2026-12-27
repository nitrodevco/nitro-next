/**
 * One furni of the inventory and the stacks the furni grid shows them in (`FurnitureItem`,
 * `GroupItem`), with the group's rules as plain functions over the store's data.
 *
 * A group keeps the type, category, stuff data and extra it was created with; its items are in the
 * order they were pushed. Only the selected group's item index is ever read, so it lives in the
 * furni slice (`furniSelectedItemIndex`): it picks the item the preview, the placement and the
 * external image view use. A group's items all share the type the trade filters on, so the trade
 * ignores it.
 */
import { IObjectData, MapDataType } from '@nitrodevco/nitro-api';
import { IFurniListAddOrUpdateFurni, ITradeRequirement, TradeRequirementNodeType, TradeRequirementType } from '@nitrodevco/nitro-packets';

export interface InventoryFurniItem {
    /** The strip id: what the inventory and trade packets address. */
    id: number;
    /** The room item id: what a trade's item list and the locks name. */
    ref: number;
    typeId: number;
    category: number;
    isWallItem: boolean;
    stuffData: IObjectData;
    /** 0 for a wall item, which the packet sends none for. */
    extra: number;
    /** `groupable`: `isGroupable && !isRented`. */
    groupable: boolean;
    tradeable: boolean;
    recyclable: boolean;
    sellable: boolean;
    isRented: boolean;
    /** As the packet gave it (-1 when not rented). */
    rentSeconds: number;
    rentReceivedAt: number;
    hasRentPeriodStarted: boolean;
    flatId: number;
    /** In a trade. */
    locked: boolean;
    /** Only a trade's item list carries it. */
    creationDate?: Date;
}

export interface InventoryFurniGroup {
    /** Stands in for Flash's group instance: selection and React keys follow it. */
    id: number;
    typeId: number;
    category: number;
    stuffData: IObjectData;
    extra: number;
    items: InventoryFurniItem[];
    /** The thumb's green background. */
    hasUnseenItems: boolean;
}

/** The categories of the three room layout papers. */
export const INVENTORY_FURNI_CATEGORY_WALLPAPER = 2;
export const INVENTORY_FURNI_CATEGORY_FLOOR = 3;
export const INVENTORY_FURNI_CATEGORY_LANDSCAPE = 4;

/** A room layout paper is previewed on the room's planes and applied rather than placed. */
export const isRoomLayoutCategory = (category: number): boolean =>
    (category === INVENTORY_FURNI_CATEGORY_WALLPAPER) || (category === INVENTORY_FURNI_CATEGORY_FLOOR) || (category === INVENTORY_FURNI_CATEGORY_LANDSCAPE);

/** The categories the group rules name. */
export const INVENTORY_FURNI_CATEGORY_POST_IT = 5;
export const INVENTORY_FURNI_CATEGORY_POSTER = 6;
/** A song disk, whose `extra` is its song's id. */
export const INVENTORY_FURNI_CATEGORY_TRAX_SONG = 8;
/** An ecotron box, which the trade's popup names with its creation date. */
export const INVENTORY_FURNI_CATEGORY_ECOTRON_BOX = 10;
export const INVENTORY_FURNI_CATEGORY_GUILD_FURNI = 17;
export const INVENTORY_FURNI_CATEGORY_RARE = 19;
export const INVENTORY_FURNI_CATEGORY_CHEST_BROWN = 24;
export const INVENTORY_FURNI_CATEGORY_CHEST_GOLD = 25;

/** No more own items than this in one trade. */
export const INVENTORY_TRADE_MAX_ITEMS = 1500;
export const INVENTORY_FURNI_MIN_ITEMS_TO_SHOW_COUNTER = 2;

/** A new item, unlocked unless `locked` says otherwise; an update is the same read keeping the lock. */
export const createInventoryFurniItem = (data: IFurniListAddOrUpdateFurni, locked: boolean = false): InventoryFurniItem => ({
    id: data.itemId,
    ref: data.roomItemId,
    typeId: data.itemTypeId,
    category: data.category,
    isWallItem: data.isWallItem,
    stuffData: data.stuffData,
    extra: data.extra ?? 0,
    groupable: data.isGroupable && !data.isRented,
    tradeable: data.isTradeable,
    recyclable: data.isRecyclable,
    sellable: data.isSellable,
    isRented: !!data.isRented,
    rentSeconds: data.secondsToExpiration,
    rentReceivedAt: data.expirationTimeStamp,
    hasRentPeriodStarted: data.hasRentPeriodStarted,
    flatId: data.flatId,
    locked,
});

/**
 * -1 when the packet gave none; a period that has started counts down from when the packet arrived,
 * never below 0; one that has not stays as it came.
 */
export const getInventoryFurniSecondsToExpiration = (item: InventoryFurniItem, now: number = Date.now()): number => {
    if (item.rentSeconds === -1) return -1;

    if (!item.hasRentPeriodStarted) return item.rentSeconds;

    return Math.max(0, Math.trunc(item.rentSeconds - ((now - item.rentReceivedAt) / 1000)));
};

/** Only a map stuff data carries one. */
export const getStuffDataContentsCount = (stuffData: IObjectData): number => {
    if (!(stuffData instanceof MapDataType)) return 0;

    const value = stuffData.getValue('contents_count');

    return value ? (parseInt(value, 10) || 0) : 0;
};

export const getStuffDataChestName = (stuffData: IObjectData): string => ((stuffData instanceof MapDataType) ? stuffData.chestName : '');

/** The last item pushed. */
export const peekInventoryFurni = (group: InventoryFurniGroup): InventoryFurniItem | undefined => group.items[group.items.length - 1];

/** An index past the items reads as the last. */
const clampInventoryFurniItemIndex = (group: InventoryFurniGroup, index: number): number => ((index >= group.items.length) ? Math.max(0, group.items.length - 1) : index);

/** The item at the selected index, or the last pushed while the index is -1 or names no item. */
export const getInventoryFurniSelectedItem = (group: InventoryFurniGroup, selectedItemIndex: number): InventoryFurniItem | undefined => {
    const index = clampInventoryFurniItemIndex(group, selectedItemIndex);

    return ((index >= 0) ? group.items[index] : undefined) ?? peekInventoryFurni(group);
};

/** One further, back to 0 past the last item. */
export const getNextInventoryFurniItemIndex = (group: InventoryFurniGroup, selectedItemIndex: number): number => {
    const next = clampInventoryFurniItemIndex(group, selectedItemIndex) + 1;

    return (next >= group.items.length) ? 0 : next;
};

/** The wall item with this strip id, in any group. */
export const getInventoryWallItemById = (groups: readonly InventoryFurniGroup[], itemId: number): InventoryFurniItem | undefined => {
    for (const group of groups) {
        const item = group.items.find(entry => entry.id === itemId);

        if (item?.isWallItem) return item;
    }

    return undefined;
};

export const isInventoryFurniGroupWallItem = (group: InventoryFurniGroup): boolean => group.items[0]?.isWallItem ?? false;

/**
 * The strip ids of the non-rented items in the first group of the type: a new array each call, empty
 * without such a group.
 */
export const getNonRentedInventoryIds = (groups: readonly InventoryFurniGroup[], typeId: number, isWallItem: boolean): number[] | undefined => {
    const group = groups.find(furniGroup => (furniGroup.typeId === typeId) && (isInventoryFurniGroupWallItem(furniGroup) === isWallItem));

    if (!group) return undefined;

    return group.items.filter(furni => !furni.isRented).map(furni => furni.id);
};

/** An empty group takes anything. */
export const isInventoryFurniGroupGroupable = (group: InventoryFurniGroup): boolean => group.items[0]?.groupable ?? true;

/** A post-it stack counts the sheets in its stuff data. */
export const getInventoryFurniTotalCount = (group: InventoryFurniGroup): number => {
    if (group.category !== INVENTORY_FURNI_CATEGORY_POST_IT) return group.items.length;

    return group.items.reduce((total, item) => total + (parseInt(item.stuffData.getLegacyString(), 10) || 0), 0);
};

export const getInventoryFurniUnlockedCount = (group: InventoryFurniGroup): number => {
    if (group.category === INVENTORY_FURNI_CATEGORY_POST_IT) return getInventoryFurniTotalCount(group);

    return group.items.filter(item => !item.locked).length;
};

export const getInventoryFurniTradeableCount = (group: InventoryFurniGroup, unlockedOnly: boolean = true): number => group.items.filter(item => item.tradeable && (!unlockedOnly || !item.locked)).length;

/** The recyclable items no trade has locked. */
export const getInventoryFurniRecyclableCount = (group: InventoryFurniGroup): number => group.items.filter(item => item.recyclable && !item.locked).length;

/**
 * The item to put into the room after the one just placed. A placement starts from the last item and
 * walks down the stack, so the next one is the nearest unlocked item below the placed one. The
 * placed item is still in the group when the room reports it (the server removes it after the
 * request), which is why its position, not the group's size, says where to look. Nothing is left
 * when it was the lowest.
 */
export const findNextInventoryFurniToPlace = (group: InventoryFurniGroup, placedItemId: number): InventoryFurniItem | undefined => {
    const placedIndex = group.items.findIndex(item => item.id === placedItemId);

    for (let index = placedIndex - 1; index >= 0; index--) {
        if (!group.items[index].locked) return group.items[index];
    }

    return undefined;
};

/** Ignores the selected item index (see the module header). */
export const getInventoryFurniOneForTrade = (group: InventoryFurniGroup): InventoryFurniItem | undefined => group.items.find(item => !item.locked && item.tradeable);

/** Up to `count` unlocked tradeable items of the first one's type. */
export const getInventoryFurniItemsForTrade = (group: InventoryFurniGroup, count: number): InventoryFurniItem[] => {
    const first = getInventoryFurniOneForTrade(group);

    if (!first) return [];

    const items: InventoryFurniItem[] = [];

    for (const item of group.items) {
        if (items.length >= count) break;

        if (!item.locked && item.tradeable && (item.typeId === first.typeId)) items.push(item);
    }

    return items;
};

/** The type is one the requirement's "you give" nodes name. */
const canOfferNormalFurni = (requirement: ITradeRequirement, group: InventoryFurniGroup): boolean => {
    const youGiveRule = requirement.rules?.definition.youGiveRule;

    if (!youGiveRule) return false;

    const item = peekInventoryFurni(group);

    if (!item) return false;

    const types = youGiveRule.flatMap(rule => rule.nodes).flatMap(node => (((Number(node.type) === Number(TradeRequirementNodeType.Furni)) && node.itemType) ? [ node.itemType ] : []));

    if (!item.isWallItem) return types.some(type => !type.isWallItem && (type.typeId === item.typeId));

    const posterId = item.stuffData.getLegacyString();

    if ((item.category === INVENTORY_FURNI_CATEGORY_POSTER) && !types.some(type => type.isWallItem && (type.legacyPosterId.length > 0) && (type.legacyPosterId === posterId))) return false;

    return types.some(type => type.isWallItem && (type.typeId === item.typeId));
};

/** A "you give" node asks for coins. */
const canOfferCreditFurni = (requirement: ITradeRequirement): boolean => !!requirement.rules?.definition.youGiveRule?.some(rule => rule.nodes.some(node => Number(node.type) === Number(TradeRequirementNodeType.Coin)));

/**
 * What the furni grid shows while a wired trade runs. `className` is the group's furni data class
 * name, whose `CF_` prefix marks credit furni.
 */
export const canOfferInventoryFurniToWiredTrade = (requirement: ITradeRequirement | undefined, group: InventoryFurniGroup, className: string): boolean => {
    if (!requirement) return true;

    if (getInventoryFurniTradeableCount(group, false) === 0) return false;

    const isCreditFurni = className.indexOf('CF_') === 0;

    switch (requirement.type) {
        case TradeRequirementType.AnyAll:
            return true;
        case TradeRequirementType.AnyFurni:
            return !isCreditFurni;
        case TradeRequirementType.AnyCoins:
            return isCreditFurni;
        case TradeRequirementType.Rules:
            return isCreditFurni ? canOfferCreditFurni(requirement) : canOfferNormalFurni(requirement, group);
        default:
            return true;
    }
};
