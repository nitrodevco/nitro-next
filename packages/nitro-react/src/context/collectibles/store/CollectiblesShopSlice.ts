/**
 * The shop tab (`ShopTab`): the offers, taken once and grouped under the localized name of their
 * category in the order the categories first appear, the active category, the selected offer and its
 * preview.
 */
import type { INftStoreOffer } from '@nitrodevco/nitro-packets';
import { StateCreator } from 'zustand';

import { COLLECTIBLE_PREVIEW_PLACEHOLDER, CollectiblePreview } from './CollectiblesPreview';

export interface CollectiblesShopPreviewInfo {
    productName: string;
    price: string;
    mintLimitVisible: boolean;
    mintLimitText: string;
    buyEnabled: boolean;
}

type State = {
    shopWaiting: boolean;
    shopReady: boolean;
    /** In list order. */
    shopCategories: string[];
    shopOffersByCategory: Record<string, INftStoreOffer[]>;
    shopActiveCategory: string | null;
    /** -1 for none. */
    shopSelectedIndex: number;
    shopPreview: CollectiblePreview;
    shopPreviewInfo: CollectiblesShopPreviewInfo | null;
};

type Actions = {
    patchCollectiblesShop: (patch: Partial<State>) => void;
};

export const CollectiblesShopSliceInitialState: State = {
    shopWaiting: false,
    shopReady: false,
    shopCategories: [],
    shopOffersByCategory: {},
    shopActiveCategory: null,
    shopSelectedIndex: -1,
    shopPreview: COLLECTIBLE_PREVIEW_PLACEHOLDER,
    shopPreviewInfo: null,
};

export type CollectiblesShopSlice = State & Actions;

export const createCollectiblesShopSlice: StateCreator<CollectiblesShopSlice, [], [], CollectiblesShopSlice> = set => ({
    ...CollectiblesShopSliceInitialState,
    patchCollectiblesShop: patch => set(patch),
});
