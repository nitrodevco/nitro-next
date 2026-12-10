import { useStore } from 'zustand';

import { NewModerationToolStore, newModerationToolStore } from './store/NewModerationToolStore';

/** A slice of the NewModerationToolStore (`NewModerationTool`), re-rendering only when that slice changes. */
export function useNewModerationToolStore<T>(selector: (state: NewModerationToolStore) => T) {
    return useStore(newModerationToolStore, selector);
}
