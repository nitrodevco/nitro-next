import { useStore } from 'zustand';

import { GroupStore, groupStore } from './store/GroupStore';

export function useGroupStore<T>(selector: (state: GroupStore) => T) {
    return useStore(groupStore, selector);
}
