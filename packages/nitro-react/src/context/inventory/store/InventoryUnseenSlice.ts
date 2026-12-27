/**
 * The inventory's unseen item tracker (`UnseenItemTracker`): per category, the ids the server said
 * are new (`UnseenItemsMessage`, added to what is held) and the ones the furni grid has already
 * moved to its top.
 *
 * The slice only keeps the sets. `inventoryUnseenCommands` runs these actions and tells the server
 * (`ResetUnseenItemsComposer`) when they say something changed.
 *
 * Nothing sends `ResetUnseenItemIdsComposer`, as no class in the Flash client calls for it.
 *
 * Habbicons have no category here, as their controller keeps the unseen ones itself.
 * `drift/constants.py` holds `UnseenItemCategory` to the class.
 */
import { StateCreator } from 'zustand';

/** The unseen item categories. */
export class UnseenItemCategory {
    public static readonly OWNED_FURNI = 1;
    public static readonly RENTED_FURNI = 2;
    public static readonly PET = 3;
    public static readonly BADGE = 4;
    public static readonly BOT = 5;
    public static readonly GAMES = 6;
    public static readonly COLLECTIBLES = 7;
    /** The categories the inventory's own count sums. */
    public static readonly INVENTORY_CATEGORIES = [ 1, 2, 3, 4, 5 ];
}

/** Ids per category, each list without repeats in the order the ids arrived. */
export type UnseenItemIds = Readonly<Record<number, readonly number[]>>;

type State = {
    unseenItems: UnseenItemIds;
    /** The unseen ids whose furni group has been moved to the top of the grid once. */
    unseenMovedToTop: UnseenItemIds;
};

type Actions = {
    addUnseenItems: (category: number, ids: readonly number[]) => void;
    /** Sends nothing. True when the category held anything, and is now empty. */
    resetUnseenCategory: (category: number) => boolean;
    /** Sends nothing. True when nothing is left, which is when Flash sends the reset. */
    resetUnseenCategoryIfEmpty: (category: number) => boolean;
    /** True when the id was unseen. */
    removeUnseenItem: (category: number, id: number) => boolean;
};

export const InventoryUnseenSliceInitialState: State = {
    unseenItems: {},
    unseenMovedToTop: {},
};

export type InventoryUnseenSlice = State & Actions;

/** The same object when nothing is new. */
export const addUnseenItemIds = (lists: UnseenItemIds, category: number, ids: readonly number[]): UnseenItemIds => {
    const held = lists[category] ?? [];
    const added = [ ...new Set(ids) ].filter(id => !held.includes(id));

    if (!added.length && lists[category]) return lists;

    return { ...lists, [category]: [ ...held, ...added ] };
};

/** The same object when none was held. */
export const removeUnseenItemIds = (lists: UnseenItemIds, category: number, ids: readonly number[]): UnseenItemIds => {
    const held = lists[category];

    if (!held || !ids.some(id => held.includes(id))) return lists;

    return { ...lists, [category]: held.filter(id => !ids.includes(id)) };
};

const deleteCategory = (lists: UnseenItemIds, category: number): UnseenItemIds => {
    if (!(category in lists)) return lists;

    const rest: Record<number, readonly number[]> = { ...lists };

    delete rest[category];

    return rest;
};

export const isUnseenItem = (lists: UnseenItemIds, category: number, id: number): boolean => lists[category]?.includes(id) ?? false;

export const getUnseenItemCount = (lists: UnseenItemIds, category: number): number => lists[category]?.length ?? 0;

export const getUnseenInventoryCount = (lists: UnseenItemIds): number => UnseenItemCategory.INVENTORY_CATEGORIES.reduce((total, category) => total + getUnseenItemCount(lists, category), 0);

export const createInventoryUnseenSlice: StateCreator<InventoryUnseenSlice, [], [], InventoryUnseenSlice> = (set, get) => ({
    ...InventoryUnseenSliceInitialState,
    addUnseenItems: (category, ids) => set(x => ({ unseenItems: addUnseenItemIds(x.unseenItems, category, ids) })),
    resetUnseenCategory: (category) => {
        if (!getUnseenItemCount(get().unseenItems, category)) return false;

        set(x => ({ unseenItems: deleteCategory(x.unseenItems, category), unseenMovedToTop: deleteCategory(x.unseenMovedToTop, category) }));

        return true;
    },
    resetUnseenCategoryIfEmpty: (category) => {
        if (getUnseenItemCount(get().unseenItems, category)) return false;

        set(x => ({ unseenItems: deleteCategory(x.unseenItems, category), unseenMovedToTop: deleteCategory(x.unseenMovedToTop, category) }));

        return true;
    },
    removeUnseenItem: (category, id) => {
        if (!isUnseenItem(get().unseenItems, category, id)) return false;

        set(x => ({ unseenItems: removeUnseenItemIds(x.unseenItems, category, [ id ]), unseenMovedToTop: removeUnseenItemIds(x.unseenMovedToTop, category, [ id ]) }));

        return true;
    },
});
