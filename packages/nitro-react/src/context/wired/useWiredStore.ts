import { useStore } from 'zustand';

import { WiredStore, wiredStore } from './store/WiredStore';

/**
 * A slice of the WiredStore, re-rendering only when that slice changes. It needs no provider. Select
 * one field per call, never an object literal.
 */
export function useWiredStore<T>(selector: (state: WiredStore) => T) {
    return useStore(wiredStore, selector);
}
