/**
 * The collectibles a user wears, as the user infostand shows them: two badges that open cards. The
 * data comes from the room's user data (`UserData.collectibles`, `null` for a blocked user or while
 * the server has not said), read under the `avatar_collectibles` capability. The NFT avatar's token
 * shows on its card alone.
 *
 * Pure: the furni table comes in as the system store holds it. Flash takes the first matching furni
 * in furnidata order; the table is keyed by id, so here it is the lowest id that matches.
 */
import { FurnitureSpecialType, IAvatarCollectibles, IFurnitureData } from '@nitrodevco/nitro-api';

/** One collectible worn, as handed to the cards. */
export interface WornCollectibleItem {
    /** The furni naming the figure set: its type id, whose icon the card shows. */
    furniId: number;
    /** The furni's localized name. */
    name: string;
    serial: number;
    /** How many the series has; 0 or less for a series without a size. */
    size: number;
}

/** The two badges: `nft_trigger` for the NFT avatar, `ltd_trigger` for the numbered clothing. */
export type WornCollectibleTrigger = 'nft' | 'ltd';

/** One card of `worn_collectible_cards`. */
export interface WornCollectibleCard {
    name: string;
    serial: string;
    /** The furni whose icon the card shows; none for the NFT avatar's card, which shows `icon_nft`. */
    furniId?: number;
}

/** The cards stand this far from the infostand's border. */
const CARDS_GAP = 4;

/**
 * The clothing worn that has a serial above zero and whose figure set a `figure_purchasable_set`
 * furni names in its custom params (a comma-separated list of set ids). Each entry has that furni's
 * id and name, the serial and the series size. Entries are told apart by the name and serial alone,
 * so a second one of the same pair is dropped whatever its size; one that no furni names is skipped.
 */
export const wornCollectibleItems = (collectibles: IAvatarCollectibles | null | undefined, floorItems: Record<number, IFurnitureData>): WornCollectibleItem[] => {
    const items: WornCollectibleItem[] = [];
    const numbered = collectibles?.items.filter(item => item.serialNumber > 0) ?? [];

    if (!numbered.length) return items;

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
 * The cards a badge opens. The NFT badge opens one: `nftAvatarLabel` and `#<token>`. The LTD badge
 * opens one per item: its name and `<serial> / <size>`, or the serial alone for a series without a
 * size.
 */
export const wornCollectibleCards = (trigger: WornCollectibleTrigger, token: string, items: readonly WornCollectibleItem[], nftAvatarLabel: string): WornCollectibleCard[] => {
    if (trigger === 'nft') return [ { name: nftAvatarLabel, serial: `#${token}` } ];

    return items.map(item => ({
        name: item.name,
        serial: (item.size > 0) ? `${item.serial} / ${item.size}` : String(item.serial),
        furniId: item.furniId,
    }));
};

/** What the cards are placed by, in screen coordinates. */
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
 * The cards go 4 left of the infostand's border, or 4 right of it where there is no room on the
 * left, centred on the badge's height and kept on the desktop.
 */
export const placeWornCollectibleCards = (placement: WornCollectibleCardsPlacement): { x: number; y: number } => {
    const { borderLeft, borderRight, triggerTop, triggerHeight, width, height, desktopWidth, desktopHeight } = placement;
    const left = borderLeft - width - CARDS_GAP;

    return {
        x: Math.max(0, Math.min((left >= 0) ? left : (borderRight + CARDS_GAP), desktopWidth - width)),
        y: Math.max(0, Math.min(Math.round(triggerTop + ((triggerHeight - height) / 2)), desktopHeight - height)),
    };
};
