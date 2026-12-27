import { useStore } from 'zustand';

import { GameCenterStore, gameCenterStore } from './store/GameCenterStore';

export function useGameCenterStore<T>(selector: (state: GameCenterStore) => T) {
    return useStore(gameCenterStore, selector);
}
