import { useStore } from 'zustand';

import { TargetedOfferStore, targetedOfferStore } from './store/TargetedOfferStore';

/**
 * A slice of the TargetedOfferStore, re-rendering only when that slice changes. It needs no
 * provider. Select one field per call, never an object literal.
 */
export function useTargetedOfferStore<T>(selector: (state: TargetedOfferStore) => T) {
    return useStore(targetedOfferStore, selector);
}
