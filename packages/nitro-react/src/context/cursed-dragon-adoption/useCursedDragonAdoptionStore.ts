import { useStore } from 'zustand';

import { CursedDragonAdoptionStore, cursedDragonAdoptionStore } from './store/CursedDragonAdoptionStore';

/** Select one field per call, never an object literal. */
export function useCursedDragonAdoptionStore<T>(selector: (state: CursedDragonAdoptionStore) => T) {
    return useStore(cursedDragonAdoptionStore, selector);
}
