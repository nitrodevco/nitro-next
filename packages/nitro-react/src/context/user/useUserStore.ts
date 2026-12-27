import { useStore } from 'zustand';

import { UserStore, userStore } from './store';

/** A slice of the UserStore, re-rendering only when that slice changes. It needs no provider. */
export function useUserStore<T>(selector: (state: UserStore) => T) {
    return useStore(userStore, selector);
}
