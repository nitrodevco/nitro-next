/**
 * The collectibles store (`CollectiblesController`): the hub, the NFT reward box and the purchase
 * confirmation of a token pack or shop offer.
 *
 * An app-wide singleton: the hub is built on the first `collectibles/open` and afterwards only
 * hidden and shown, so its tabs are found as they were left. Nothing here is per room.
 */
import { createStore } from 'zustand';

import { CollectiblesClaimsSlice, createCollectiblesClaimsSlice } from './CollectiblesClaimsSlice';
import { CollectiblesCollectionsSlice, createCollectiblesCollectionsSlice } from './CollectiblesCollectionsSlice';
import { CollectiblesHubSlice, createCollectiblesHubSlice } from './CollectiblesHubSlice';
import { CollectiblesMintSlice, createCollectiblesMintSlice } from './CollectiblesMintSlice';
import { CollectiblesPurchaseSlice, createCollectiblesPurchaseSlice } from './CollectiblesPurchaseSlice';
import { CollectiblesRewardBoxSlice, createCollectiblesRewardBoxSlice } from './CollectiblesRewardBoxSlice';
import { CollectiblesShopSlice, createCollectiblesShopSlice } from './CollectiblesShopSlice';
import { CollectiblesTransferSlice, createCollectiblesTransferSlice } from './CollectiblesTransferSlice';

export type CollectiblesStore = CollectiblesHubSlice & CollectiblesCollectionsSlice & CollectiblesMintSlice & CollectiblesShopSlice & CollectiblesClaimsSlice & CollectiblesTransferSlice & CollectiblesRewardBoxSlice & CollectiblesPurchaseSlice;

export const createCollectiblesStore = () => createStore<CollectiblesStore>()((set, get, store) => ({
    ...createCollectiblesHubSlice(set, get, store),
    ...createCollectiblesCollectionsSlice(set, get, store),
    ...createCollectiblesMintSlice(set, get, store),
    ...createCollectiblesShopSlice(set, get, store),
    ...createCollectiblesClaimsSlice(set, get, store),
    ...createCollectiblesTransferSlice(set, get, store),
    ...createCollectiblesRewardBoxSlice(set, get, store),
    ...createCollectiblesPurchaseSlice(set, get, store),
}));

export const collectiblesStore = createCollectiblesStore();
