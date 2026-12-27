/**
 * The one store of each catalogue type, made when first asked for. Anything outside a catalogue
 * window reads it here, as what a catalogue knows (the Builders Club membership and furni count) is
 * for the rest of the client too.
 */
import { CatalogTypeEnum } from '@nitrodevco/nitro-api';
import { StoreApi } from 'zustand';

import { CatalogStore, createCatalogStore } from './store';

const catalogStores = new Map<CatalogTypeEnum, StoreApi<CatalogStore>>();

export const getCatalogStore = (catalogType: CatalogTypeEnum): StoreApi<CatalogStore> => {
    let store = catalogStores.get(catalogType);

    if (!store) {
        store = createCatalogStore(catalogType);

        catalogStores.set(catalogType, store);
    }

    return store;
};

/** The stores made so far: a catalogue nobody has opened has no widget to tell. */
export const getCreatedCatalogStores = (): StoreApi<CatalogStore>[] => [ ...catalogStores.values() ];
