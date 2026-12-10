import { useStore } from 'zustand';

import { SoundStore, soundStore } from './store/SoundStore';

/**
 * A slice of the SoundStore (the music controller's song cache), re-rendering only when that slice
 * changes. It reads the app-wide singleton, so it works anywhere.
 */
export function useSoundStore<T>(selector: (state: SoundStore) => T) {
    return useStore(soundStore, selector);
}
