/**
 * The purchase confirmation of a mint token pack or a shop offer. Flash uses the catalogue's one
 * `PurchaseConfirmationDialog`; ours lives in the catalogue window's store and sells catalogue
 * offers only, so the collectibles hub keeps its own: the offer, the wallet it is bought into, the
 * shop offer's preview and whether the buy was sent.
 */
import type { IMintTokenOffer, INftStoreOffer } from '@nitrodevco/nitro-packets';
import { StateCreator } from 'zustand';

import { COLLECTIBLE_PREVIEW_EASTER_EGG_INITIAL, COLLECTIBLE_PREVIEW_NONE, CollectiblePreview, CollectiblePreviewEasterEgg } from './CollectiblesPreview';

export type CollectiblesPurchaseOffer =
    | { kind: 'mint_token'; offer: IMintTokenOffer }
    | { kind: 'nft'; offer: INftStoreOffer };

type State = {
    purchaseOffer: CollectiblesPurchaseOffer | null;
    purchaseWallet: string;
    /** The buy and cancel buttons are disabled. */
    purchasing: boolean;
    purchasePreview: CollectiblePreview;
    purchasePreviewEasterEgg: CollectiblePreviewEasterEgg;
};

type Actions = {
    patchCollectiblesPurchase: (patch: Partial<State>) => void;
};

export const CollectiblesPurchaseSliceInitialState: State = {
    purchaseOffer: null,
    purchaseWallet: '',
    purchasing: false,
    purchasePreview: COLLECTIBLE_PREVIEW_NONE,
    purchasePreviewEasterEgg: COLLECTIBLE_PREVIEW_EASTER_EGG_INITIAL,
};

export type CollectiblesPurchaseSlice = State & Actions;

export const createCollectiblesPurchaseSlice: StateCreator<CollectiblesPurchaseSlice, [], [], CollectiblesPurchaseSlice> = set => ({
    ...CollectiblesPurchaseSliceInitialState,
    patchCollectiblesPurchase: patch => set(patch),
});
