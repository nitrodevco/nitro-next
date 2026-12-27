import { useStore } from 'zustand';

import { AvatarEditorStore, avatarEditorStore } from './store';

/**
 * Reads the app-wide avatar editor store, so no provider is needed. What it holds survives the
 * window closing.
 */
export function useAvatarEditorStore<T>(selector: (state: AvatarEditorStore) => T) {
    return useStore(avatarEditorStore, selector);
}
