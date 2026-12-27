/**
 * The inventory's two thumbs, furni and collectible, as bindings over their templates. The furni
 * page shows them in its grid and the trade in its slots, each adding what a press does.
 */
import { ITradeNftAsset } from '@nitrodevco/nitro-packets';
import { GetRoomEngine } from '@nitrodevco/nitro-renderer';

import {
    getInventoryFurniRecyclableCount,
    getInventoryFurniSecondsToExpiration,
    getInventoryFurniUnlockedCount,
    getStuffDataContentsCount,
    INVENTORY_FURNI_CATEGORY_CHEST_BROWN,
    INVENTORY_FURNI_CATEGORY_CHEST_GOLD,
    INVENTORY_FURNI_MIN_ITEMS_TO_SHOW_COUNTER,
    InventoryFurniGroup,
    isInventoryFurniGroupWallItem,
} from '#base/context/inventory';
import { LayoutImage, TemplateBindings, TemplateWindows } from '#base/theme';
import { LimitedItemGridOverlayView } from '#base/views/shared/LimitedItemGridOverlayView';
import { RarityItemGridOverlayView } from '#base/views/shared/RarityItemGridOverlayView';

import { ChestItemGridOverlayView, ChestOverlayColor } from './ChestItemGridOverlayView';
import { InventoryNftIcon } from './InventoryNftIcon';
import { inventoryThumbLook } from './inventoryPage';

/** The size of a thumb in a trade cell, and of each of its windows. */
const TRADE_SLOT_SIZE = 40;

/**
 * A thumb's `arrange` in a trade cell: the thumb and every window directly in it made
 * `TRADE_SLOT_SIZE`, the latter at 0,0.
 */
export const fixTradeItemWindow = ({ root }: TemplateWindows) => {
    const thumb = root();

    if (!thumb) return;

    thumb.setWidth(TRADE_SLOT_SIZE);
    thumb.setHeight(TRADE_SLOT_SIZE);

    for (const child of thumb.children) child.setRectangle(0, 0, TRADE_SLOT_SIZE, TRADE_SLOT_SIZE);
};

/** The icon's blend with nothing unlocked. */
const LOCKED_ALPHA = 0.2;

/** Used when the config has no `purchase.rent.warning_duration_seconds`. */
export const DEFAULT_RENT_WARNING_SECONDS = 172800;

/** The unlocked count shows from this many up. */
const MIN_NFT_ITEMS_TO_SHOW_COUNTER = 2;

export const getInventoryFurniIconUrl = (group: InventoryFurniGroup): string => {
    const engine = GetRoomEngine();

    return (isInventoryFurniGroupWallItem(group) ? engine.getFurnitureWallIconUrl(group.typeId, group.stuffData.getLegacyString() || undefined) : engine.getFurnitureFloorIconUrl(group.typeId)) ?? '';
};

/** Gold for category 25, brown for 24. */
const chestColorOf = (group: InventoryFurniGroup): ChestOverlayColor | undefined => {
    if (group.category === INVENTORY_FURNI_CATEGORY_CHEST_GOLD) return 'gold';
    if (group.category === INVENTORY_FURNI_CATEGORY_CHEST_BROWN) return 'brown';

    return undefined;
};

export interface InventoryFurniThumbState {
    selected: boolean;
    unseen: boolean;
    /** The recycler is running. */
    showRecyclable: boolean;
    /** `purchase.rent.warning_duration_seconds`: a started rent with less left than this shows as ending. */
    rentWarningSeconds?: number;
}

/**
 * A rented group's mark: not started, ending within the warning time, or started. Nothing for a
 * group that is not rented, which its first item says.
 */
const rentStateAsset = (group: InventoryFurniGroup, warningSeconds: number): string | undefined => {
    const item = group.items[0];

    if (!item?.isRented) return undefined;

    if (!item.hasRentPeriodStarted) return 'habbo-window-manager-com-inventory_thumb_rent_not_started';

    return (getInventoryFurniSecondsToExpiration(item) < warningSeconds) ? 'habbo-window-manager-com-inventory_thumb_rent_ending' : 'habbo-window-manager-com-inventory_thumb_rent_started';
};

/**
 * The thumb's ground and outline, icon, unlocked count, recycle and rent marks, and the first plaque
 * that applies: a limited edition's, a rarity's, a chest's.
 */
export const inventoryFurniThumbBindings = (group: InventoryFurniGroup, { selected, unseen, showRecyclable, rentWarningSeconds = DEFAULT_RENT_WARNING_SECONDS }: InventoryFurniThumbState): TemplateBindings => {
    const unlocked = getInventoryFurniUnlockedCount(group);
    const rentState = rentStateAsset(group, rentWarningSeconds);
    const unique = group.stuffData.uniqueNumber > 0;
    const rare = !unique && (group.stuffData.rarityLevel >= 0);
    const chest = (!unique && !rare) ? chestColorOf(group) : undefined;

    return {
        ...inventoryThumbLook(selected, unseen),
        bitmap: { asset: getInventoryFurniIconUrl(group), alpha: (unlocked <= 0) ? LOCKED_ALPHA : 1 },
        number_container: { visible: unlocked >= INVENTORY_FURNI_MIN_ITEMS_TO_SHOW_COUNTER },
        number: { caption: String(unlocked) },
        recyclable_container: { visible: showRecyclable && (getInventoryFurniRecyclableCount(group) > 0) },
        rent_state: rentState ? { visible: true, asset: rentState } : { visible: false },
        unique_item_background_bitmap: { visible: unique },
        unique_item_overlay_container: unique ? { visible: true, children: <LimitedItemGridOverlayView serialNumber={group.stuffData.uniqueNumber} /> } : { visible: false },
        rarity_item_overlay_container: rare ? { visible: true, children: <RarityItemGridOverlayView rarityLevel={group.stuffData.rarityLevel} /> } : { visible: false },
        chest_overlay_container: chest
            ? {
                    visible: true,
                    children: (
                        <ChestItemGridOverlayView
                            contentsCount={getStuffDataContentsCount(group.stuffData)}
                            color={chest}
                        />
                    ),
                }
            : { visible: false },
        chest_background_bitmap: chest ? { visible: true, asset: LayoutImage(`habbo-window-manager-com/chest_overlay_${chest}_background.png`) } : { visible: false },
    };
};

export const inventoryNftThumbBindings = (asset: ITradeNftAsset, unlockedCount: number, selected: boolean): TemplateBindings => ({
    ...inventoryThumbLook(selected, false),
    nft_icon: { alpha: (unlockedCount === 0) ? LOCKED_ALPHA : 1, children: <InventoryNftIcon asset={asset} /> },
    number_container: { visible: unlockedCount >= MIN_NFT_ITEMS_TO_SHOW_COUNTER },
    number: { caption: String(unlockedCount) },
});
