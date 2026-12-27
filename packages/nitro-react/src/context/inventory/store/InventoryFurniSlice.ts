/**
 * The inventory's furni (`FurniModel`): the group items the grid shows, which one is selected,
 * whether the list has arrived and whether it is still current (`FurniListInvalidate` clears that so
 * it is asked for again).
 *
 * - `insertFurniture`: a complete `FurniList` is diffed against what is held. Items gone are
 *   removed, new ones added, the rest left as they are. Flash's "first list" test never passes, so
 *   the first item is selected only when nothing is.
 * - Which group an item joins: a non-groupable item (and a rented one) gets a group of its own,
 *   except rares (19), which stack by rarity level, and chests (24, 25), which stack only while
 *   empty and unnamed. Groupable items stack by type and wall or floor, posters (6) also by poster
 *   id and guild furni (17) by equal stuff data.
 * - A rented item whose time has run out leaves the list.
 * - Locks mark the items whose room item id is in a running trade.
 * - An item the unseen item tracker names (category 1, or 2 for a rented one) makes a new group at
 *   the top of the grid, or moves the group it stacks onto there; anything else goes to the bottom.
 *   Pushing an item sets the group's `hasUnseenItems` to whether that item is unseen, so a seen item
 *   stacked onto a new group takes the mark off again, as in Flash. An item that arrives in
 *   `FurniListAddOrUpdate` marks its group whatever the tracker says.
 * - `updateFurniUnseenThumbs` runs when the tracker gains ids and over the groups
 *   `FurniListAddOrUpdate` created: a group holding an unseen id is marked, and moved to the top the
 *   first time each id is seen there.
 *
 * This client has no rentables category, so `resetUnseenItems` always resets category 1 and a rented
 * group's mark stays until the list is replaced, as in Flash. The recycler and the marketplace lock
 * items by strip id through `setFurniItemLocks`, and `updateFurniLocks` counts their items with the
 * trade's.
 */
import { LegacyDataType } from '@nitrodevco/nitro-api';
import { IFurniListAddOrUpdateFurni } from '@nitrodevco/nitro-packets';
import { StateCreator } from 'zustand';

import {
    createInventoryFurniItem,
    getInventoryFurniSecondsToExpiration,
    getInventoryFurniTotalCount,
    getStuffDataChestName,
    getStuffDataContentsCount,
    INVENTORY_FURNI_CATEGORY_CHEST_BROWN,
    INVENTORY_FURNI_CATEGORY_CHEST_GOLD,
    INVENTORY_FURNI_CATEGORY_GUILD_FURNI,
    INVENTORY_FURNI_CATEGORY_POST_IT,
    INVENTORY_FURNI_CATEGORY_POSTER,
    INVENTORY_FURNI_CATEGORY_RARE,
    InventoryFurniGroup,
    InventoryFurniItem,
    isInventoryFurniGroupGroupable,
    isInventoryFurniGroupWallItem,
} from './InventoryFurniGroup';
import { keepInventorySelection } from './inventorySelection';
import { addUnseenItemIds, InventoryUnseenSlice, isUnseenItem, UnseenItemCategory, UnseenItemIds } from './InventoryUnseenSlice';

type State = {
    /** In grid order. */
    furniGroups: InventoryFurniGroup[];
    /** The selected group's `id`, -1 for none. */
    furniSelectedGroupId: number;
    /**
     * The selected group's item index: -1 until `nextItemButton` pages through it, and again
     * whenever a group is selected.
     */
    furniSelectedItemIndex: number;
    /** A complete list has arrived; `FurniListAddOrUpdate` is ignored before that. */
    furniListInitialized: boolean;
    /** False until the list arrives and after `FurniListInvalidate`. */
    furniCategoryInitialized: boolean;
};

type Actions = {
    /**
     * Takes a complete list. Returns the items it added, each of which Flash offers to
     * `HabboCatalog.itemAddedToInventory`.
     */
    insertFurniture: (furni: Map<number, IFurniListAddOrUpdateFurni>) => IFurniListAddOrUpdateFurni[];
    /** Returns the items it added, as `insertFurniture`. */
    addOrUpdateFurni: (furni: IFurniListAddOrUpdateFurni[]) => IFurniListAddOrUpdateFurni[];
    /** True when the strip id was held, which is when the unseen items are reset next. */
    removeFurni: (stripId: number) => boolean;
    /** Every strip id that is held goes; true when any was, which is when the unseen items are reset next. */
    removeFurnis: (stripIds: readonly number[]) => boolean;
    /** Removes every group whose first item is a rented one whose time has run out; returns how many went. */
    removeExpiredRentedFurni: () => number;
    /**
     * A post-it stack's sheets left after one was stuck to a wall; the item's legacy stuff data
     * holds the count.
     */
    updatePostItCount: (stripId: number, count: number) => void;
    invalidateFurni: () => void;
    /** Selects this group and no other. */
    selectFurniGroup: (groupId: number) => void;
    setFurniSelectedItemIndex: (index: number) => void;
    /** Takes the room item ids every lock source holds; none removes all locks. */
    updateFurniLocks: (lockedRefs: number[]) => void;
    /**
     * Locks or unlocks the items with these strip ids: what the recycler and the marketplace lock by
     * hand.
     */
    setFurniItemLocks: (itemIds: readonly number[], locked: boolean) => void;
    /** No non-rented group is new any more. */
    resetFurniUnseenItems: () => void;
    /** Over every group, after the tracker gained ids. */
    updateFurniUnseenThumbs: () => void;
};

export const getSelectedFurniGroup = ({ furniGroups, furniSelectedGroupId }: Pick<State, 'furniGroups' | 'furniSelectedGroupId'>): InventoryFurniGroup | undefined =>
    furniGroups.find(group => group.id === furniSelectedGroupId);

export const InventoryFurniSliceInitialState: State = {
    furniGroups: [],
    furniSelectedGroupId: -1,
    furniSelectedItemIndex: -1,
    furniListInitialized: false,
    furniCategoryInitialized: false,
};

export type InventoryFurniSlice = State & Actions;

let nextGroupId = 1;

/**
 * A copy of the group list that copies a group (and its item list) the first time it is changed, so
 * an unchanged group keeps its identity and its thumb does not re-render.
 */
class FurniGroupsDraft {
    public readonly groups: InventoryFurniGroup[];
    private readonly _copied = new Set<InventoryFurniGroup>();

    constructor(groups: InventoryFurniGroup[]) {
        this.groups = [ ...groups ];
    }

    public edit(index: number): InventoryFurniGroup {
        const group = this.groups[index];

        if (this._copied.has(group)) return group;

        const copy = { ...group, items: [ ...group.items ] };

        this.groups[index] = copy;
        this._copied.add(copy);

        return copy;
    }

    public add(group: InventoryFurniGroup, top: boolean = false) {
        this._copied.add(group);

        if (top) this.groups.unshift(group);
        else this.groups.push(group);
    }

    public moveToTop(index: number) {
        const [ group ] = this.groups.splice(index, 1);

        this.groups.unshift(group);
    }

    public indexOfItem(stripId: number): number {
        return this.groups.findIndex(group => group.items.some(item => item.id === stripId));
    }
}

/** A rented item is tracked under the rentables' category. */
const isUnseenFurni = (unseenItems: UnseenItemIds, item: InventoryFurniItem): boolean => isUnseenItem(unseenItems, item.isRented ? UnseenItemCategory.RENTED_FURNI : UnseenItemCategory.OWNED_FURNI, item.id);

/** An unseen item's group goes to the top, any other to the bottom. */
const createGroup = (draft: FurniGroupsDraft, item: InventoryFurniItem, unseen: boolean): InventoryFurniGroup => {
    const group: InventoryFurniGroup = { id: nextGroupId++, typeId: item.typeId, category: item.category, stuffData: item.stuffData, extra: item.extra, items: [ item ], hasUnseenItems: unseen };

    draft.add(group, unseen);

    return group;
};

/** A strip id already held only loses its lock, and the group is new exactly when the item is. */
const pushItem = (group: InventoryFurniGroup, item: InventoryFurniItem, unseen: boolean) => {
    const index = group.items.findIndex(existing => existing.id === item.id);

    if (index === -1) group.items.push(item);
    else if (group.items[index].locked) group.items[index] = { ...group.items[index], locked: false };

    group.hasUnseenItems = unseen;
};

/** The group an item stacks onto; the chest rule has no `break`, so the last match wins. */
const findStackGroupIndex = (groups: InventoryFurniGroup[], item: InventoryFurniItem): number => {
    let found = -1;

    for (let index = 0; index < groups.length; index++) {
        const group = groups[index];

        if ((group.typeId !== item.typeId) || (isInventoryFurniGroupWallItem(group) !== item.isWallItem)) continue;

        if (item.category === INVENTORY_FURNI_CATEGORY_RARE) {
            if (group.stuffData.rarityLevel === item.stuffData.rarityLevel) return index;
        } else if ((item.category === INVENTORY_FURNI_CATEGORY_CHEST_GOLD) || (item.category === INVENTORY_FURNI_CATEGORY_CHEST_BROWN)) {
            if ((getStuffDataContentsCount(group.stuffData) === 0) && (getStuffDataContentsCount(item.stuffData) === 0) && (getStuffDataChestName(group.stuffData) === '') && (getStuffDataChestName(item.stuffData) === '')) found = index;
        } else if (isInventoryFurniGroupGroupable(group)) {
            if (item.category === INVENTORY_FURNI_CATEGORY_POSTER) {
                if (group.stuffData.getLegacyString() === item.stuffData.getLegacyString()) return index;
            } else if (item.category !== INVENTORY_FURNI_CATEGORY_GUILD_FURNI) {
                return index;
            } else if (item.stuffData.compare(group.stuffData)) {
                return index;
            }
        }
    }

    return found;
};

/**
 * `isInit` means the item is from the full list, not from a packet naming a new item. Returns the
 * group the item went into.
 */
const addOrUpdateItem = (draft: FurniGroupsDraft, item: InventoryFurniItem, isInit: boolean, unseenItems: UnseenItemIds): InventoryFurniGroup => {
    const isStackable = item.groupable || (item.category === INVENTORY_FURNI_CATEGORY_RARE) || (item.category === INVENTORY_FURNI_CATEGORY_CHEST_BROWN) || (item.category === INVENTORY_FURNI_CATEGORY_CHEST_GOLD);
    const unseen = isUnseenFurni(unseenItems, item);
    let group: InventoryFurniGroup;

    if (!isStackable) {
        // A group of the type that already holds the strip id is left alone.
        const index = draft.groups.findIndex(existing => (existing.typeId === item.typeId) && existing.items.some(held => held.id === item.id));

        group = (index === -1) ? createGroup(draft, item, unseen) : draft.edit(index);
    } else {
        const index = findStackGroupIndex(draft.groups, item);

        if (index === -1) {
            group = createGroup(draft, item, unseen);
        } else {
            group = draft.edit(index);
            pushItem(group, item, unseen);

            if (unseen) draft.moveToTop(index);
        }
    }

    if (!isInit) group.hasUnseenItems = true;

    return group;
};

/**
 * Runs over `targets` (every group when left out). A group is judged by the first of its items the
 * tracker names in either furni category: it is marked, and moved to the top when that id has not
 * moved a group there before, which is then recorded in both categories, as Flash does. A group
 * already marked whose id has moved before is left where it is. Returns the tracker's moved-to-top
 * lists with the new ids in them.
 */
const updateUnseenThumbs = (draft: FurniGroupsDraft, targets: readonly InventoryFurniGroup[] | undefined, unseenItems: UnseenItemIds, movedToTop: UnseenItemIds): UnseenItemIds => {
    const unseen = new Set([ ...(unseenItems[UnseenItemCategory.OWNED_FURNI] ?? []), ...(unseenItems[UnseenItemCategory.RENTED_FURNI] ?? []) ]);

    if (!unseen.size) return movedToTop;

    let moved = movedToTop;

    // Flash walks the list it reorders; moving the current group to the front leaves every later one
    // where it was, so each is visited once, in the original order.
    for (const target of targets ?? [ ...draft.groups ]) {
        const id = target.items.map(item => item.id).find(itemId => unseen.has(itemId));

        if (id === undefined) continue;

        const movedOwned = isUnseenItem(moved, UnseenItemCategory.OWNED_FURNI, id);
        const movedRented = isUnseenItem(moved, UnseenItemCategory.RENTED_FURNI, id);
        const moves = !movedOwned || !movedRented;
        const index = draft.groups.findIndex(group => group.id === target.id);

        if ((index === -1) || (draft.groups[index].hasUnseenItems && !moves)) continue;

        draft.edit(index).hasUnseenItems = true;

        if (!moves) continue;

        draft.moveToTop(index);

        if (!movedOwned) moved = addUnseenItemIds(moved, UnseenItemCategory.OWNED_FURNI, [ id ]);

        if (!movedRented) moved = addUnseenItemIds(moved, UnseenItemCategory.RENTED_FURNI, [ id ]);
    }

    return moved;
};

/** A post-it stack answers for its first item only. */
const getAllStripIds = (groups: InventoryFurniGroup[]): Set<number> => {
    const ids = new Set<number>();

    for (const group of groups) {
        const count = (group.category === INVENTORY_FURNI_CATEGORY_POST_IT) ? 1 : getInventoryFurniTotalCount(group);

        for (let index = 0; (index < count) && (index < group.items.length); index++) ids.add(group.items[index].id);
    }

    return ids;
};

/** True when the strip id was held. */
const removeItem = (draft: FurniGroupsDraft, stripId: number): boolean => {
    const index = draft.indexOfItem(stripId);

    if (index === -1) return false;

    const group = draft.edit(index);

    group.items = group.items.filter(item => item.id !== stripId);

    if (getInventoryFurniTotalCount(group) <= 0) draft.groups.splice(index, 1);

    return true;
};

/**
 * No group is new any longer. The same list when nothing changes.
 *
 * Flash's furni page holds only the owned groups (the rented ones are on the rentables page); here
 * both are on one page and both categories are reset with it, so every group loses its mark.
 */
const resetUnseen = (groups: InventoryFurniGroup[]): InventoryFurniGroup[] => {
    const isNew = (group: InventoryFurniGroup) => group.hasUnseenItems;

    if (!groups.some(isNew)) return groups;

    return groups.map(group => (isNew(group) ? { ...group, hasUnseenItems: false } : group));
};

/** Keeps the selection, and forgets the paged item when another group takes it. */
const keepFurniSelection = (groups: InventoryFurniGroup[], x: State): Pick<State, 'furniSelectedGroupId' | 'furniSelectedItemIndex'> => {
    const furniSelectedGroupId = keepInventorySelection(groups, x.furniSelectedGroupId);

    return { furniSelectedGroupId, furniSelectedItemIndex: (furniSelectedGroupId === x.furniSelectedGroupId) ? x.furniSelectedItemIndex : -1 };
};

export const createInventoryFurniSlice: StateCreator<InventoryFurniSlice & InventoryUnseenSlice, [], [], InventoryFurniSlice> = (set, get) => ({
    ...InventoryFurniSliceInitialState,
    insertFurniture: (furni) => {
        const x = get();
        const draft = new FurniGroupsDraft(x.furniGroups);
        const held = getAllStripIds(x.furniGroups);
        const addedFurni: IFurniListAddOrUpdateFurni[] = [];

        for (const stripId of held) {
            if (!furni.has(stripId)) removeItem(draft, stripId);
        }

        for (const [ stripId, data ] of furni) {
            if (held.has(stripId)) continue;

            addOrUpdateItem(draft, createInventoryFurniItem(data), true, x.unseenItems);
            addedFurni.push(data);
        }

        set({
            furniGroups: draft.groups,
            ...keepFurniSelection(draft.groups, x),
            furniListInitialized: true,
            furniCategoryInitialized: true,
        });

        return addedFurni;
    },
    addOrUpdateFurni: (furni) => {
        const x = get();

        if (!x.furniListInitialized) return [];

        const draft = new FurniGroupsDraft(x.furniGroups);
        const added: InventoryFurniGroup[] = [];
        const addedFurni: IFurniListAddOrUpdateFurni[] = [];

        for (const data of furni) {
            const index = draft.indexOfItem(data.itemId);

            if (index === -1) {
                added.push(addOrUpdateItem(draft, createInventoryFurniItem(data), false, x.unseenItems));
                addedFurni.push(data);

                continue;
            }

            // Everything the packet carries, the lock kept.
            const group = draft.edit(index);
            const itemIndex = group.items.findIndex(item => item.id === data.itemId);

            group.items[itemIndex] = createInventoryFurniItem(data, group.items[itemIndex].locked);
            group.hasUnseenItems = true;
        }

        const unseenMovedToTop = added.length ? updateUnseenThumbs(draft, added, x.unseenItems, x.unseenMovedToTop) : x.unseenMovedToTop;

        set({ furniGroups: draft.groups, unseenMovedToTop });

        return addedFurni;
    },
    removeFurni: (stripId) => {
        const x = get();
        const draft = new FurniGroupsDraft(x.furniGroups);

        if (!removeItem(draft, stripId)) return false;

        set({ furniGroups: draft.groups, ...keepFurniSelection(draft.groups, x) });

        return true;
    },
    removeFurnis: (stripIds) => {
        const x = get();
        const draft = new FurniGroupsDraft(x.furniGroups);
        let removed = false;

        for (const stripId of stripIds) removed = removeItem(draft, stripId) || removed;

        if (!removed) return false;

        set({ furniGroups: draft.groups, ...keepFurniSelection(draft.groups, x) });

        return true;
    },
    removeExpiredRentedFurni: () => {
        const x = get();
        const expired = x.furniGroups
            .map(group => group.items[0])
            .filter(item => item && item.isRented && item.hasRentPeriodStarted && (getInventoryFurniSecondsToExpiration(item) <= 0))
            .map(item => item.id);

        if (!expired.length) return 0;

        const draft = new FurniGroupsDraft(x.furniGroups);

        for (const stripId of expired) removeItem(draft, stripId);

        set({ furniGroups: draft.groups, ...keepFurniSelection(draft.groups, x) });

        return expired.length;
    },
    updatePostItCount: (stripId, count) => set((x) => {
        const draft = new FurniGroupsDraft(x.furniGroups);
        const index = draft.indexOfItem(stripId);

        if (index === -1) return x;

        const group = draft.edit(index);
        const itemIndex = group.items.findIndex(item => item.id === stripId);
        const stuffData = new LegacyDataType();

        stuffData.setString(String(count));
        group.items[itemIndex] = { ...group.items[itemIndex], stuffData };

        return { furniGroups: draft.groups };
    }),
    invalidateFurni: () => set({ furniCategoryInitialized: false }),
    selectFurniGroup: furniSelectedGroupId => set({ furniSelectedGroupId, furniSelectedItemIndex: -1 }),
    setFurniSelectedItemIndex: furniSelectedItemIndex => set({ furniSelectedItemIndex }),
    updateFurniLocks: lockedRefs => set((x) => {
        const refs = new Set(lockedRefs);
        let changed = false;

        // Also removes all locks when nothing is locked anywhere.
        const groups = x.furniGroups.map((group) => {
            if (!group.items.some(item => item.locked !== refs.has(item.ref))) return group;

            changed = true;

            return { ...group, items: group.items.map(item => ((item.locked === refs.has(item.ref)) ? item : { ...item, locked: refs.has(item.ref) })) };
        });

        return changed ? { furniGroups: groups } : x;
    }),
    setFurniItemLocks: (itemIds, locked) => set((x) => {
        const ids = new Set(itemIds);
        let changed = false;

        const groups = x.furniGroups.map((group) => {
            if (!group.items.some(item => ids.has(item.id) && (item.locked !== locked))) return group;

            changed = true;

            return { ...group, items: group.items.map(item => ((ids.has(item.id) && (item.locked !== locked)) ? { ...item, locked } : item)) };
        });

        return changed ? { furniGroups: groups } : x;
    }),
    resetFurniUnseenItems: () => set((x) => {
        const furniGroups = resetUnseen(x.furniGroups);

        return (furniGroups === x.furniGroups) ? x : { furniGroups };
    }),
    updateFurniUnseenThumbs: () => set((x) => {
        const draft = new FurniGroupsDraft(x.furniGroups);
        const unseenMovedToTop = updateUnseenThumbs(draft, undefined, x.unseenItems, x.unseenMovedToTop);

        if ((unseenMovedToTop === x.unseenMovedToTop) && draft.groups.every((group, index) => group === x.furniGroups[index])) return x;

        return { furniGroups: draft.groups, unseenMovedToTop };
    }),
});
