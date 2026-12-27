/**
 * What the habbicon controller keeps between packets: the user's habbicons, the recently used ones,
 * the shop's sets and habbicons, and the flags of its requests (`HabbiconController`).
 *
 * Flash changes the shared parser objects in place; here each change builds new ones.
 *
 * Which habbicons are new is a set kept here, not in the inventory's unseen item tracker, so seeing
 * them tells the server nothing.
 *
 * `change` is the last change the hub reacts to: its `habbiconId` and `collectionId` pick what it
 * refreshes.
 */
import type { IHabbiconShopCollection, IHabbiconShopItem } from '@nitrodevco/nitro-packets';
import { StateCreator } from 'zustand';

import { HabbiconState } from '../HabbiconState';

export const HABBICON_RECENT_LIMIT = 10;

export interface HabbiconControllerChange {
    seq: number;
    type: 'owned' | 'shop' | 'status' | 'recent';
    habbiconId: number;
    collectionId: number;
}

type State = {
    /** Habbicon id to state: 1 claimable, 2 owned, 3 favourite. */
    ownedHabbicons: Record<number, number>;
    /** Most recent first. */
    recentHabbiconIds: number[];
    /** In the server's order. */
    shopCollections: IHabbiconShopCollection[];
    /** Every shop habbicon by id, `HabbiconInfo` answers included. */
    shopItems: Record<number, IHabbiconShopItem>;
    hasLoadedOwnedHabbicons: boolean;
    hasLoadedShopData: boolean;
    /** A `GetHabbiconShopData` is on its way. */
    shopDataRequested: boolean;
    /** A buy or claim was sent, and the next purchase result is the controller's. */
    pendingPurchaseRefresh: boolean;
    /** The habbicons that are new to the user, in the order they came, each once. */
    unseenHabbiconIds: number[];
    change: HabbiconControllerChange;
};

type Actions = {
    /** Replaces the owned list and the recent ids. */
    setOwnedHabbicons: (owned: Record<number, number>, recentHabbiconIds: number[]) => void;
    /** A stored state (1 to 3) keeps the habbicon, any other drops it, then the shop data follows. */
    setHabbiconStatus: (habbiconId: number, habbiconState: number) => void;
    setShopData: (collections: IHabbiconShopCollection[]) => void;
    /** The habbicon is cached and written into its set. */
    setShopItem: (item: IHabbiconShopItem) => void;
    setShopDataRequested: (requested: boolean) => void;
    setPendingPurchaseRefresh: (pending: boolean) => void;
    /** True when the habbicon was not unseen yet. */
    addUnseenHabbicon: (habbiconId: number) => boolean;
    /** True when it was unseen. */
    removeUnseenHabbicon: (habbiconId: number) => boolean;
    /** True when any was unseen. */
    resetUnseenHabbicons: () => boolean;
    /** Moved (or added) to the front, the list cut at `HABBICON_RECENT_LIMIT`. */
    addRecentHabbiconId: (habbiconId: number) => void;
    notifyHabbiconChange: (type: HabbiconControllerChange['type'], habbiconId?: number, collectionId?: number) => void;
};

export const HabbiconControllerSliceInitialState: State = {
    ownedHabbicons: {},
    recentHabbiconIds: [],
    shopCollections: [],
    shopItems: {},
    hasLoadedOwnedHabbicons: false,
    hasLoadedShopData: false,
    shopDataRequested: false,
    pendingPurchaseRefresh: false,
    unseenHabbiconIds: [],
    change: { seq: 0, type: 'shop', habbiconId: 0, collectionId: 0 },
};

export type HabbiconControllerSlice = State & Actions;

export const isStoredHabbiconState = (state: number): boolean => (state === HabbiconState.CLAIMABLE) || (state === HabbiconState.OWNED) || (state === HabbiconState.FAVORITE);

/** A claimable habbicon became owned or favourite. */
export const isClaimedHabbiconTransition = (from: number, to: number): boolean => (from === HabbiconState.CLAIMABLE) && ((to === HabbiconState.OWNED) || (to === HabbiconState.FAVORITE));

/** Every habbicon of the set is in a stored state. */
const isCollectionCompleted = (collection: IHabbiconShopCollection): boolean => (collection.habbicons.length > 0) && collection.habbicons.every(item => isStoredHabbiconState(item.state));

type ShopState = Pick<State, 'ownedHabbicons' | 'shopCollections' | 'shopItems'>;

/**
 * A set's reward takes the state as its reward state and nothing else changes. Otherwise the cached
 * habbicon (or the one given) takes it and replaces its entry in its set, and a set that is now
 * complete has its reward made claimable unless it is already owned.
 */
const updateCachedShopItemState = (current: ShopState, habbiconId: number, habbiconState: number, given?: IHabbiconShopItem): ShopState => {
    const rewardIndex = current.shopCollections.findIndex(collection => collection.rewardHabbiconId === habbiconId);

    if (rewardIndex >= 0) {
        const shopCollections = [ ...current.shopCollections ];

        shopCollections[rewardIndex] = { ...shopCollections[rewardIndex], rewardState: habbiconState };

        return { ...current, shopCollections };
    }

    const cached = given ?? current.shopItems[habbiconId];

    if (!cached) return current;

    const item: IHabbiconShopItem = { ...cached, state: habbiconState };
    const shopItems = { ...current.shopItems, [habbiconId]: item };
    const collectionIndex = current.shopCollections.findIndex(collection => collection.collectionId === item.collectionId);

    if (collectionIndex < 0) return { ...current, shopItems };

    const collection = current.shopCollections[collectionIndex];
    const habbicons = [ ...collection.habbicons ];
    const entryIndex = habbicons.findIndex(entry => entry.habbiconId === habbiconId);

    if (entryIndex >= 0) habbicons[entryIndex] = item;

    const updated: IHabbiconShopCollection = { ...collection, habbicons };
    let ownedHabbicons = current.ownedHabbicons;

    updated.completed = isCollectionCompleted(updated);

    if (updated.completed && (updated.rewardHabbiconId > 0) && (updated.rewardState !== HabbiconState.OWNED) && (updated.rewardState !== HabbiconState.FAVORITE)) {
        updated.rewardState = HabbiconState.CLAIMABLE;
        ownedHabbicons = { ...ownedHabbicons, [updated.rewardHabbiconId]: HabbiconState.CLAIMABLE };
    }

    const shopCollections = [ ...current.shopCollections ];

    shopCollections[collectionIndex] = updated;

    return { ownedHabbicons, shopCollections, shopItems };
};

const nextChange = (change: HabbiconControllerChange, type: HabbiconControllerChange['type'], habbiconId: number = 0, collectionId: number = 0): HabbiconControllerChange => ({ seq: change.seq + 1, type, habbiconId, collectionId });

export const createHabbiconControllerSlice: StateCreator<HabbiconControllerSlice, [], [], HabbiconControllerSlice> = (set, get) => ({
    ...HabbiconControllerSliceInitialState,
    setOwnedHabbicons: (ownedHabbicons, recentHabbiconIds) => set({ ownedHabbicons, recentHabbiconIds: [ ...recentHabbiconIds ], hasLoadedOwnedHabbicons: true }),
    setHabbiconStatus: (habbiconId, habbiconState) => set((x) => {
        const ownedHabbicons = { ...x.ownedHabbicons };

        if (isStoredHabbiconState(habbiconState)) ownedHabbicons[habbiconId] = habbiconState;
        else delete ownedHabbicons[habbiconId];

        return updateCachedShopItemState({ ownedHabbicons, shopCollections: x.shopCollections, shopItems: x.shopItems }, habbiconId, habbiconState);
    }),
    setShopData: (collections) => {
        const shopItems: Record<number, IHabbiconShopItem> = {};

        for (const collection of collections) {
            for (const item of collection.habbicons) shopItems[item.habbiconId] = item;
        }

        set({ shopCollections: collections, shopItems, hasLoadedShopData: true, shopDataRequested: false });
    },
    setShopItem: item => set((x) => {
        const cached = { ...x, shopItems: { ...x.shopItems, [item.habbiconId]: item } };

        return updateCachedShopItemState(cached, item.habbiconId, item.state, item);
    }),
    setShopDataRequested: shopDataRequested => set({ shopDataRequested }),
    setPendingPurchaseRefresh: pendingPurchaseRefresh => set({ pendingPurchaseRefresh }),
    addUnseenHabbicon: (habbiconId) => {
        if (get().unseenHabbiconIds.includes(habbiconId)) return false;

        set(x => ({ unseenHabbiconIds: [ ...x.unseenHabbiconIds, habbiconId ] }));

        return true;
    },
    removeUnseenHabbicon: (habbiconId) => {
        if (!get().unseenHabbiconIds.includes(habbiconId)) return false;

        set(x => ({ unseenHabbiconIds: x.unseenHabbiconIds.filter(id => id !== habbiconId) }));

        return true;
    },
    resetUnseenHabbicons: () => {
        if (!get().unseenHabbiconIds.length) return false;

        set({ unseenHabbiconIds: [] });

        return true;
    },
    addRecentHabbiconId: (habbiconId) => {
        if (habbiconId <= 0) return;

        set(x => ({ recentHabbiconIds: [ habbiconId, ...x.recentHabbiconIds.filter(id => id !== habbiconId) ].slice(0, HABBICON_RECENT_LIMIT) }));
    },
    notifyHabbiconChange: (type, habbiconId = 0, collectionId = 0) => set(x => ({ change: nextChange(x.change, type, habbiconId, collectionId) })),
});
