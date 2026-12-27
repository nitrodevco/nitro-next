import { useStore } from 'zustand';

import { CollectiblesStore, collectiblesStore } from './store/CollectiblesStore';

/** Select one field per call, never an object literal. */
export function useCollectiblesStore<T>(selector: (state: CollectiblesStore) => T) {
    return useStore(collectiblesStore, selector);
}
