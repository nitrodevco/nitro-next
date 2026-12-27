/**
 * The habbicon hub's constants. `HabbiconState` is the state the server gives a habbicon:
 * `NOT_OWNED` is the only one a price makes buyable, `FAVORITE` counts as owned, and no Flash class
 * reads `STATE_4` or `REWARD`.
 */
export const HabbiconState = {
    NOT_OWNED: 0,
    CLAIMABLE: 1,
    OWNED: 2,
    FAVORITE: 3,
    STATE_4: 4,
    REWARD: 5,
} as const;

/** The hub's three tabs. */
export const HabbiconTabMode = {
    ALL_SETS: 'all_sets',
    OWNED: 'owned',
    FAVOURITED: 'favourited',
} as const;

export type HabbiconTabModeName = typeof HabbiconTabMode[keyof typeof HabbiconTabMode];

/** What the item popup offers for the habbicon it is open on. */
export const HabbiconPopupMode = {
    CLAIM: 'claim',
    PURCHASE: 'purchase',
    ADD_FAVORITE: 'add_favorite',
    REMOVE_FAVORITE: 'remove_favorite',
    INFO: 'info',
} as const;

export type HabbiconPopupModeName = typeof HabbiconPopupMode[keyof typeof HabbiconPopupMode];

/** The flags `HabbiconPopupMode.resolve` reads off a `HabbiconEntryModel`. */
export interface HabbiconPopupModeSource {
    favorite: boolean;
    owned: boolean;
    claimable: boolean;
    isReward: boolean;
    purchasable: boolean;
}

/**
 * A favourite can be unfavourited, an owned one favourited, a claimable one claimed; a reward or an
 * unpriced habbicon only shows its state.
 */
export const resolveHabbiconPopupMode = (entry: HabbiconPopupModeSource | undefined): HabbiconPopupModeName => {
    if (!entry) return HabbiconPopupMode.PURCHASE;
    if (entry.favorite) return HabbiconPopupMode.REMOVE_FAVORITE;
    if (entry.owned) return HabbiconPopupMode.ADD_FAVORITE;
    if (entry.claimable) return HabbiconPopupMode.CLAIM;
    if (entry.isReward || !entry.purchasable) return HabbiconPopupMode.INFO;

    return HabbiconPopupMode.PURCHASE;
};
