/**
 * The collectibles a user wears, as the user infostand shows them since build 128: two badges that open cards
 * (`UnknownClass_16f02a`, which `InfoStandUserView` makes over its `info_border`). The data comes from
 * the room's user data (`UserData.collectibles`, `null` for a blocked user or while the server has
 * not said), read under the `avatar_collectibles` capability.
 *
 * - `wornCollectibleItems` is the list `InfoStandUserView.updateBadges2` builds for the LTD badge:
 *   each entry with a serial above zero whose figure set a `figure_purchasable_set` furni names in
 *   its custom params (a comma-separated list of set ids, each trimmed), as that furni's id, name,
 *   the serial and the series size. Entries are told apart by the name and serial alone, so a second
 *   one of the same pair is dropped whatever its size; one no furni names is skipped. The NFT
 *   avatar's token is handed over beside it, as it is.
 * - `wornCollectibleCards` is what `open` fills the cards with for the badge under the pointer.
 * - `placeWornCollectibleCards` is where `open` puts the cards. Build 128's badge showed the NFT
 *   avatar's token in `nft_serial`; build 135's footer has no such field, and its token shows on the card alone.
 *
 * Pure: the furni table comes in as the system store holds it. Flash takes the first matching furni
 * in furnidata order; the table is keyed by id, so here it is the lowest id that matches.
 */
import { FurnitureSpecialType, IAvatarCollectibles, IFurnitureData } from '@nitrodevco/nitro-api';

/** One collectible worn, as `updateBadges2` hands it to the cards (`update`'s second argument). */
export interface WornCollectibleItem {
    /** The furni naming the figure set: its type id, whose icon the card shows (`getFurnitureIcon`). */
    furniId: number;
    /** Its `localizedName`. */
    name: string;
    serial: number;
    /** How many the series has; 0 or less for a series without a size. */
    size: number;
}

/** The two badges: `nft_trigger` for the NFT avatar, `ltd_trigger` for the numbered clothing. */
export type WornCollectibleTrigger = 'nft' | 'ltd';

/** One card of `worn_collectible_cards` (`unk_c97dfe`'s arguments). */
export interface WornCollectibleCard {
    /** `item_name`. */
    name: string;
    /** `serial`. */
    serial: string;
    /** The furni whose icon the card shows; none for the NFT avatar's card, which shows `icon_nft`. */
    furniId?: number;
}

/** `open`: the cards stand this far from the infostand's border. */
const CARDS_GAP = 4;

/** `InfoStandUserView.updateBadges2` (build 128): the clothing worn that has a serial, by the furni naming its set. */
export const wornCollectibleItems = (collectibles: IAvatarCollectibles | null | undefined, floorItems: Record<number, IFurnitureData>): WornCollectibleItem[] => {
    const items: WornCollectibleItem[] = [];
    const numbered = collectibles?.items.filter(item => item.serialNumber > 0) ?? [];

    if (!numbered.length) return items;

    // `getFloorItemsDataByCategory(FurniCategory.FIGURE_PURCHASABLE_SET)` - the furnidata's special type.
    const clothing = Object.values(floorItems).filter(item => item.specialType === FurnitureSpecialType.FigurePurchasableSet);

    for (const item of numbered) {
        const setId = String(item.figureSetId);
        const furni = clothing.find(entry => entry.customParams.split(',').some(param => param.trim() === setId));

        if (!furni || items.some(entry => (entry.name === furni.localizedName) && (entry.serial === item.serialNumber))) continue;

        items.push({ furniId: furni.id, name: furni.localizedName, serial: item.serialNumber, size: item.seriesSize });
    }

    return items;
};

/**
 * `UnknownClass_16f02a.open`: the cards a badge opens - for the NFT badge one, `nftAvatarLabel` and
 * `#<token>`; for the LTD badge one per item, its name and `<serial> / <size>`, or the serial alone
 * for a series without a size.
 */
export const wornCollectibleCards = (trigger: WornCollectibleTrigger, token: string, items: readonly WornCollectibleItem[], nftAvatarLabel: string): WornCollectibleCard[] => {
    if (trigger === 'nft') return [ { name: nftAvatarLabel, serial: `#${token}` } ];

    return items.map(item => ({
        name: item.name,
        serial: (item.size > 0) ? `${item.serial} / ${item.size}` : String(item.serial),
        furniId: item.furniId,
    }));
};

/** What `open` places the cards by, in screen coordinates (`getGlobalRectangle`). */
export interface WornCollectibleCardsPlacement {
    /** The infostand's `info_border`. */
    borderLeft: number;
    borderRight: number;
    /** The badge that opened them. */
    triggerTop: number;
    triggerHeight: number;
    /** The cards' window. */
    width: number;
    height: number;
    /** The desktop's. */
    desktopWidth: number;
    desktopHeight: number;
}

/**
 * `UnknownClass_16f02a.open`: the cards 4 left of the infostand's border, or 4 right of it where
 * there is no room on the left, centred on the badge's height - kept on the desktop.
 */
export const placeWornCollectibleCards = (placement: WornCollectibleCardsPlacement): { x: number; y: number } => {
    const { borderLeft, borderRight, triggerTop, triggerHeight, width, height, desktopWidth, desktopHeight } = placement;
    const left = borderLeft - width - CARDS_GAP;

    return {
        x: Math.max(0, Math.min((left >= 0) ? left : (borderRight + CARDS_GAP), desktopWidth - width)),
        y: Math.max(0, Math.min(Math.round(triggerTop + ((triggerHeight - height) / 2)), desktopHeight - height)),
    };
};
