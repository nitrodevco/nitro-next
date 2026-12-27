/**
 * The NFT reward box popup (`CollectiblesRewardBoxView`): the rewards waiting to be shown, the one
 * up, and its preview with its own easter egg counter. The window is only taken off the desktop when
 * the last reward is dismissed.
 */
import type { ICollectibleBaseItem } from '@nitrodevco/nitro-packets';
import { StateCreator } from 'zustand';

import { COLLECTIBLE_PREVIEW_EASTER_EGG_INITIAL, COLLECTIBLE_PREVIEW_PLACEHOLDER, CollectiblePreview, CollectiblePreviewEasterEgg } from './CollectiblesPreview';

type State = {
    rewardBoxVisible: boolean;
    rewardBoxQueue: ICollectibleBaseItem[];
    rewardBoxCurrent: ICollectibleBaseItem | null;
    rewardBoxPreview: CollectiblePreview;
    rewardBoxPreviewEasterEgg: CollectiblePreviewEasterEgg;
};

type Actions = {
    patchCollectiblesRewardBox: (patch: Partial<State>) => void;
};

export const CollectiblesRewardBoxSliceInitialState: State = {
    rewardBoxVisible: false,
    rewardBoxQueue: [],
    rewardBoxCurrent: null,
    rewardBoxPreview: COLLECTIBLE_PREVIEW_PLACEHOLDER,
    rewardBoxPreviewEasterEgg: COLLECTIBLE_PREVIEW_EASTER_EGG_INITIAL,
};

export type CollectiblesRewardBoxSlice = State & Actions;

export const createCollectiblesRewardBoxSlice: StateCreator<CollectiblesRewardBoxSlice, [], [], CollectiblesRewardBoxSlice> = set => ({
    ...CollectiblesRewardBoxSliceInitialState,
    patchCollectiblesRewardBox: patch => set(patch),
});
