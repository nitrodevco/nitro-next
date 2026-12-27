/**
 * The hub window's state that outlives the window being closed, as Flash builds it once and only
 * takes it off the desktop: its tab and its set (by collection id) are still there when it opens
 * again.
 *
 * `purchase` is the one purchase confirmation that can be up, for a habbicon or a whole set.
 * `failedSeq` counts failed purchases, so the view can start its `RETRY_ENABLE_DELAY_MS` timer for
 * each.
 */
import { StateCreator } from 'zustand';

import type { HabbiconEntryModel, HabbiconSetModel } from '../HabbiconAlbumModel';
import { HabbiconTabMode, HabbiconTabModeName } from '../HabbiconState';

export type HabbiconPurchaseRequest =
    | { mode: 'habbicon'; item: HabbiconEntryModel }
    | { mode: 'set'; set: HabbiconSetModel };

export interface HabbiconPurchaseConfirmation {
    /** Tells one confirmation from the next, so a view opened anew starts from its own state. */
    id: number;
    request: HabbiconPurchaseRequest;
    failedSeq: number;
}

type State = {
    hubTab: HabbiconTabModeName;
    /** The selected set's collection; 0 before a set was picked, which means the first. */
    hubCollectionId: number;
    purchase: HabbiconPurchaseConfirmation | undefined;
};

type Actions = {
    setHubTab: (tab: HabbiconTabModeName) => void;
    setHubCollectionId: (collectionId: number) => void;
    openHabbiconPurchase: (request: HabbiconPurchaseRequest) => void;
    closeHabbiconPurchase: () => void;
    failHabbiconPurchase: () => void;
};

export const HabbiconHubSliceInitialState: State = {
    hubTab: HabbiconTabMode.ALL_SETS,
    hubCollectionId: 0,
    purchase: undefined,
};

export type HabbiconHubSlice = State & Actions;

let nextPurchaseId = 1;

export const createHabbiconHubSlice: StateCreator<HabbiconHubSlice, [], [], HabbiconHubSlice> = set => ({
    ...HabbiconHubSliceInitialState,
    setHubTab: hubTab => set({ hubTab }),
    setHubCollectionId: hubCollectionId => set({ hubCollectionId }),
    openHabbiconPurchase: request => set({ purchase: { id: nextPurchaseId++, request, failedSeq: 0 } }),
    closeHabbiconPurchase: () => set({ purchase: undefined }),
    failHabbiconPurchase: () => set(x => (x.purchase ? { purchase: { ...x.purchase, failedSeq: x.purchase.failedSeq + 1 } } : x)),
});
