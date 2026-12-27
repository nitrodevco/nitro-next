import { useStore } from 'zustand';

import { ProfileStore, profileStore } from './store';

export const useProfileStore = <T>(selector: (state: ProfileStore) => T) => useStore(profileStore, selector);
