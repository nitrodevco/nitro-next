/**
 * The collections tab (`CollectionsTab`, `CollectionView`): the wallet's sets, the navigation list's
 * order, the search text, the active set and its view.
 *
 * The view's state is written when Flash computes it, not derived on every render: a claim sent puts
 * the set's bonus in its claiming state, which would move the preview on to the reward at once,
 * where Flash keeps the bonus up with its button disabled until the answer.
 */
import { StateCreator } from 'zustand';

import { CollectiblePreview } from './CollectiblesPreview';
import { CollectiblesCollection } from './CollectiblesProducts';

export const COLLECTION_PREVIEW_STATUS_NONE = 0;
export const COLLECTION_PREVIEW_STATUS_BONUS = 1;
export const COLLECTION_PREVIEW_STATUS_REWARD = 2;
export const COLLECTION_PREVIEW_STATUS_COLLECTION = 3;
export const COLLECTION_PREVIEW_STATUS_ITEM = 4;

/** The sort menu's options, in Flash's order. */
export const COLLECTIONS_SORT_DEFAULT = 0;
export const COLLECTIONS_SORT_PROGRESS = 1;
export const COLLECTIONS_SORT_SCORE = 2;

export interface CollectiblesCollectionView {
    collectionId: string;
    previewStatus: number;
    /** -1 for none. */
    selectedItemIndex: number;
    preview: CollectiblePreview;
    /** The item the completion box shows; `null` when it is hidden. */
    completionItem: 'bonus' | 'reward' | null;
    completionItemName: string;
    /** Enabled while the item's claiming state is none, visible while it may be claimed. */
    claimEnabled: boolean;
    claimVisible: boolean;
    /** For the selected item. */
    productName: string;
    /** `product_info_container`: shown while `product_name_container` is hovered. */
    productInfoVisible: boolean;
    /** The info rows: type, rarity, XP. */
    productInfoEntries: { key: string; value: string }[];
}

type State = {
    /** The sets were asked for and have not arrived. */
    collectionsWaiting: boolean;
    /** `loaded_content` is up rather than `loading_contents`. */
    collectionsReady: boolean;
    /** As the server sent them. */
    collections: CollectiblesCollection[];
    /** Set ids in the order the last sort filled the list. */
    collectionsOrder: string[];
    /** -1 before the first pick. */
    collectionsSort: number;
    collectionsSearch: string;
    activeCollectionId: string | null;
    collectionView: CollectiblesCollectionView | null;
};

type Actions = {
    patchCollectiblesCollections: (patch: Partial<State>) => void;
    /** Replaces one set, by id, as a claim state moves on. */
    updateCollectiblesCollection: (collectionId: string, update: (collection: CollectiblesCollection) => CollectiblesCollection) => void;
    patchCollectiblesCollectionView: (patch: Partial<CollectiblesCollectionView>) => void;
};

export const CollectiblesCollectionsSliceInitialState: State = {
    collectionsWaiting: false,
    collectionsReady: false,
    collections: [],
    collectionsOrder: [],
    collectionsSort: -1,
    collectionsSearch: '',
    activeCollectionId: null,
    collectionView: null,
};

export type CollectiblesCollectionsSlice = State & Actions;

export const createCollectiblesCollectionsSlice: StateCreator<CollectiblesCollectionsSlice, [], [], CollectiblesCollectionsSlice> = set => ({
    ...CollectiblesCollectionsSliceInitialState,
    patchCollectiblesCollections: patch => set(patch),
    updateCollectiblesCollection: (collectionId, update) => set(x => ({ collections: x.collections.map(collection => ((collection.data.collectionId === collectionId) ? update(collection) : collection)) })),
    patchCollectiblesCollectionView: patch => set(x => (x.collectionView ? { collectionView: { ...x.collectionView, ...patch } } : x)),
});
