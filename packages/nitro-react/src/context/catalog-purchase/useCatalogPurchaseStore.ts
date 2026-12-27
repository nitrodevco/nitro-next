import { useStore } from 'zustand';

import { CatalogPurchaseStore, catalogPurchaseStore } from './store/CatalogPurchaseStore';

/**
 * Reads the app-wide purchase flows store, so no provider is needed. Select one field per call,
 * never an object literal.
 */
export function useCatalogPurchaseStore<T>(selector: (state: CatalogPurchaseStore) => T) {
    return useStore(catalogPurchaseStore, selector);
}
