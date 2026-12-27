/**
 * The furni chest's grouping of stored items into grid cells (`FurniChestView`), on plain data so
 * the store can keep the grid while the window is closed.
 *
 * A group is one cell: the storages it stands for, the first of which is the sample it draws. Cells
 * keep the order they were created in, new ones appended; `key` is a counter standing in for a
 * cell's identity, so a selection survives an update.
 */
import { FurnitureSpecialType, type IChestItemType, type IChestStorage } from '@nitrodevco/nitro-api';

/** Wall flag, type id and poster id. */
export const wiredChestItemTypeKey = (type: IChestItemType): string => `${type.isWallItem ? '1' : '0'}-${type.typeId}-${type.legacyPosterId}`;

/** One cell of the furni chest's grid. */
export interface WiredChestItemGroup {
    key: number;
    typeKey: string;
    storages: IChestStorage[];
}

/** The groups, and the index from a storage to its group. */
export interface WiredChestItemGroups {
    groups: WiredChestItemGroup[];
    nextKey: number;
}

export const EMPTY_WIRED_CHEST_ITEM_GROUPS: WiredChestItemGroups = { groups: [], nextKey: 1 };

/**
 * A limited edition item always gets a cell of its own. A monsterplant seed joins the first cell of
 * its type with the same rarity level, since seeds of one type differ only by rarity. Anything else
 * joins the first cell of its type.
 */
const findReusableGroup = (groups: WiredChestItemGroup[], storage: IChestStorage): WiredChestItemGroup | undefined => {
    const typeKey = wiredChestItemTypeKey(storage.type);
    const candidates = groups.filter(group => group.typeKey === typeKey);

    if (!candidates.length) return undefined;

    if (storage.stuffData.uniqueNumber > 0) return undefined;

    if (storage.specialType === Number(FurnitureSpecialType.MonsterplantSeed)) {
        const rarityLevel = storage.stuffData.rarityLevel;

        return candidates.find(group => group.storages[0] && (group.storages[0].stuffData.rarityLevel === rarityLevel));
    }

    return candidates[0];
};

/** Joins a cell or appends a new one, over copies. */
const addStorage = (groups: WiredChestItemGroup[], nextKey: number, storage: IChestStorage): number => {
    const group = findReusableGroup(groups, storage);

    if (group) {
        group.storages = [ ...group.storages, storage ];

        return nextKey;
    }

    groups.push({ key: nextKey, typeKey: wiredChestItemTypeKey(storage.type), storages: [ storage ] });

    return nextKey + 1;
};

export const initializeWiredChestItemGroups = (storages: IChestStorage[], nextKey: number): WiredChestItemGroups => {
    const groups: WiredChestItemGroup[] = [];

    for (const storage of storages) nextKey = addStorage(groups, nextKey, storage);

    return { groups, nextKey };
};

/**
 * The removed storages leave their cells (an emptied cell goes), the added ones join or append.
 * Surviving cells keep their place; new cells go to the end.
 */
export const updateWiredChestItemGroups = (current: WiredChestItemGroups, removed: IChestStorage[], added: IChestStorage[]): WiredChestItemGroups => {
    const removedIds = new Set(removed.map(storage => storage.inventoryId));
    const groups: WiredChestItemGroup[] = [];

    for (const group of current.groups) {
        const storages = group.storages.filter(storage => !removedIds.has(storage.inventoryId));

        if (storages.length) groups.push((storages.length === group.storages.length) ? { ...group } : { ...group, storages });
    }

    let nextKey = current.nextKey;

    for (const storage of added) nextKey = addStorage(groups, nextKey, storage);

    return { groups, nextKey };
};

/**
 * A legacy poster by its own localization, anything else by the furni data's name, or Flash's
 * literal when the type is unknown.
 */
export const getWiredChestItemName = (
    type: IChestItemType,
    specialType: number,
    translate: (key: string) => string,
    getFurnitureName: (isWallItem: boolean, typeId: number) => string | undefined,
): string => {
    if (type.isWallItem && (specialType === Number(FurnitureSpecialType.Poster)) && (type.legacyPosterId !== '')) return translate(`poster_${type.legacyPosterId}_name`);

    return getFurnitureName(type.isWallItem, type.typeId) ?? '(missing item name)';
};
