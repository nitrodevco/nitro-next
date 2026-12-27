/**
 * The minting tab (`MintInventoryListTab`): what it waits for before it is ready, the grid, the
 * token packs on sale, the selected item and its preview, and whether a mint is on its way.
 *
 * The grid is filled once. Its amounts are the non-rented inventory ids of each type, counted then
 * and again when the inventory changes (`bridgeCollectiblesInventory`).
 */
import type { ICollectiblesProductItem, IMintTokenOffer } from '@nitrodevco/nitro-packets';
import { StateCreator } from 'zustand';

import { COLLECTIBLE_PREVIEW_PLACEHOLDER, CollectiblePreview } from './CollectiblesPreview';

/** The mint went through. */
export const COLLECTIBLE_MINT_RESULT_SUCCESS = 1;

/** The product and how many of it can be minted. */
export interface CollectiblesMintItem {
    item: ICollectiblesProductItem;
    amount: number;
}

export interface CollectiblesMintPreviewInfo {
    productName: string;
    price: number;
    noFurni: boolean;
    regionLocked: boolean;
}

type State = {
    /** Still waiting for each of these five things. */
    mintTokensPending: boolean;
    mintEnabledPending: boolean;
    mintItemTypesPending: boolean;
    mintWalletPending: boolean;
    mintInventoryPending: boolean;
    mintReady: boolean;
    /** The grid has been filled. */
    mintPopulated: boolean;
    mintTokenBalance: number;
    mintingEnabled: boolean;
    mintProductItems: ICollectiblesProductItem[];
    mintItems: CollectiblesMintItem[];
    /** -1 for none. */
    mintSelectedIndex: number;
    mintTokenOffers: IMintTokenOffer[];
    mintSelectedOfferIndex: number;
    mintSilverCost: string;
    /** Disabled until an affordable pack is picked. */
    mintBuyEnabled: boolean;
    /** Set once the wallet is known; the purchase and no-wallet containers follow the wallet from then on. */
    mintWalletKnown: boolean;
    mintPreview: CollectiblePreview;
    mintPreviewInfo: CollectiblesMintPreviewInfo | null;
    mintCollectEnabled: boolean;
    /** A `MintItem` was sent and has not been answered. */
    minting: boolean;
};

type Actions = {
    patchCollectiblesMint: (patch: Partial<State>) => void;
};

export const CollectiblesMintSliceInitialState: State = {
    mintTokensPending: false,
    mintEnabledPending: false,
    mintItemTypesPending: false,
    mintWalletPending: false,
    mintInventoryPending: false,
    mintReady: false,
    mintPopulated: false,
    mintTokenBalance: 0,
    mintingEnabled: false,
    mintProductItems: [],
    mintItems: [],
    mintSelectedIndex: -1,
    mintTokenOffers: [],
    mintSelectedOfferIndex: -1,
    mintSilverCost: '1',
    mintBuyEnabled: true,
    mintWalletKnown: false,
    mintPreview: COLLECTIBLE_PREVIEW_PLACEHOLDER,
    mintPreviewInfo: null,
    mintCollectEnabled: true,
    minting: false,
};

export type CollectiblesMintSlice = State & Actions;

export const createCollectiblesMintSlice: StateCreator<CollectiblesMintSlice, [], [], CollectiblesMintSlice> = set => ({
    ...CollectiblesMintSliceInitialState,
    patchCollectiblesMint: patch => set(patch),
});
