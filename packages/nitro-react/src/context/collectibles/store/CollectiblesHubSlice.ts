/**
 * The hub window (`CollectiblesView`): whether it has been built (once, on the first
 * `collectibles/open`, then only hidden and shown), the selected tab, the wallets, the collector
 * score header and the preview easter egg counter.
 */
import { StateCreator } from 'zustand';

import { COLLECTIBLE_PREVIEW_EASTER_EGG_INITIAL, CollectiblePreviewEasterEgg } from './CollectiblesPreview';

/** The tab buttons' names in `collectible_view.xml`. */
export const COLLECTIBLES_TAB_COLLECTIONS = 'top_view_collections_button';
export const COLLECTIBLES_TAB_MINT = 'top_view_minting_button';
export const COLLECTIBLES_TAB_INFO = 'top_view_info_button';
export const COLLECTIBLES_TAB_TRANSFER = 'top_view_transfer_button';
export const COLLECTIBLES_TAB_SHOP = 'top_view_shop_button';
export const COLLECTIBLES_TAB_REWARDS = 'top_view_rewards_button';
export const COLLECTIBLES_TAB_COLLECTOR_PROFILE = 'top_view_profile_button';
export const COLLECTIBLES_TAB_LEVELS = 'top_view_levels_button';

/** How the wallet menus name the Collector wallet. */
export const COLLECTIBLES_STARDUST_WALLET_DISPLAY_NAME = 'Collector Wallet';

/** `collector_level_bg`'s layout colour, which levels 1-5 also get. */
export const COLLECTIBLES_LEVEL_COLOR_DEFAULT = 8162450;

type State = {
    /** Set once the view exists: its tabs have asked for their data and listen for it. */
    hubCreated: boolean;
    currentTab: string;
    /** Asked for and not arrived. */
    walletsRequesting: boolean;
    /** `null` until the first answer. */
    walletAddresses: string[] | null;
    stardustWallet: string | null;
    activeWallet: string | null;
    score: number;
    highestScore: number;
    level: number;
    levelColor: number;
    previewEasterEgg: CollectiblePreviewEasterEgg;
};

type Actions = {
    patchCollectiblesHub: (patch: Partial<State>) => void;
};

export const CollectiblesHubSliceInitialState: State = {
    hubCreated: false,
    currentTab: COLLECTIBLES_TAB_REWARDS,
    walletsRequesting: false,
    walletAddresses: null,
    stardustWallet: null,
    activeWallet: null,
    score: 0,
    highestScore: 0,
    level: 0,
    levelColor: COLLECTIBLES_LEVEL_COLOR_DEFAULT,
    previewEasterEgg: COLLECTIBLE_PREVIEW_EASTER_EGG_INITIAL,
};

export type CollectiblesHubSlice = State & Actions;

export const createCollectiblesHubSlice: StateCreator<CollectiblesHubSlice, [], [], CollectiblesHubSlice> = set => ({
    ...CollectiblesHubSliceInitialState,
    patchCollectiblesHub: patch => set(patch),
});
