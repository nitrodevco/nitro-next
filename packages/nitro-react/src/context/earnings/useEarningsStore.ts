import { useStore } from 'zustand';

import { EarningsStore, earningsStore } from './store/EarningsStore';

/** Select one field per call, never an object literal. */
export function useEarningsStore<T>(selector: (state: EarningsStore) => T) {
    return useStore(earningsStore, selector);
}
