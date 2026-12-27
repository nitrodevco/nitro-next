import { useStore } from 'zustand';

import { SingularNotificationStore, singularNotificationStore } from './store/SingularNotificationStore';

/**
 * A slice of the SingularNotificationStore, re-rendering only when that slice changes. It reads the
 * app-wide singleton, so there is no provider to be inside. Select one field per call, never an
 * object literal.
 */
export function useSingularNotificationStore<T>(selector: (state: SingularNotificationStore) => T) {
    return useStore(singularNotificationStore, selector);
}
