/**
 * The catalogue's purchase flows that reach past the catalogue window: dragging an offer into the
 * room, the rent and buyout confirmation, and the gift receiver.
 *
 * An app-wide singleton, unlike the window-scoped catalogue store: the room widgets and the
 * inventory call into these flows, and a drag hides the catalogue window it started from.
 */
import { createStore } from 'zustand';

import { CatalogGiftReceiverSlice, createCatalogGiftReceiverSlice } from './CatalogGiftReceiverSlice';
import { CatalogPlacementSlice, createCatalogPlacementSlice } from './CatalogPlacementSlice';
import { CatalogRentSlice, createCatalogRentSlice } from './CatalogRentSlice';

export type CatalogPurchaseStore = CatalogPlacementSlice & CatalogRentSlice & CatalogGiftReceiverSlice;

export const createCatalogPurchaseStore = () => createStore<CatalogPurchaseStore>()((set, get, store) => ({
    ...createCatalogPlacementSlice(set, get, store),
    ...createCatalogRentSlice(set, get, store),
    ...createCatalogGiftReceiverSlice(set, get, store),
}));

export const catalogPurchaseStore = createCatalogPurchaseStore();
