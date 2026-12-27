import { useStore } from 'zustand';

import { SystemStore, systemStore } from './store';

/** A slice of the SystemStore, re-rendering only when that slice changes. It needs no provider. */
export function useSystemStore<T>(selector: (state: SystemStore) => T) {
    return useStore(systemStore, selector);
}
