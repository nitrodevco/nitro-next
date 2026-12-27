import { useStore } from 'zustand';

import { ClientModulesStore, clientModulesStore } from './store';

export function useClientModulesStore<T>(selector: (state: ClientModulesStore) => T) {
    return useStore(clientModulesStore, selector);
}
