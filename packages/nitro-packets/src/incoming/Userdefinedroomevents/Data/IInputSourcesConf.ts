// Body filled by hand: the packet sync must not replace it.
/** The furni picked for the first selection (`stuffIds`). */
export const FURNI_SOURCE_FURNI_PICKS_1 = 100;
/** The furni picked for the second selection (`stuffIds2`). */
export const FURNI_SOURCE_FURNI_PICKS_2 = 101;
/** A second source id that picks into `stuffIds`, treated like `FURNI_SOURCE_FURNI_PICKS_1`. */
export const FURNI_SOURCE_FURNI_PICKS_1_ALTERNATE = 110;

/** Which sources each furni and user selection of a wired box may take, and which it starts with. */
export interface IInputSourcesConf {
    /** One list of source ids per furni selection. */
    allowedFurniSources: number[][];
    /** One list of source ids per user selection. */
    allowedUserSources: number[][];
    /**
     * The default source of each furni selection, which `furniSourceTypes` is compared with to tell
     * custom sources.
     */
    defaultFurniSources: number[];
    /** The same for the user selections. */
    defaultUserSources: number[];
}
