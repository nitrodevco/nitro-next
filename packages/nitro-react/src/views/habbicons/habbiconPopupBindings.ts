/**
 * The item popup over a clicked habbicon tile (`HabbiconPopupController`): a price and buy button,
 * what the habbicon is, or a claim or favourite button.
 */
import { HabbiconEntryModel, HabbiconPopupMode, HabbiconPopupModeName } from '#base/context/habbicons';
import { useTranslation } from '#base/context/system';
import { TemplateBindings, TemplateRect, TemplateWindows } from '#base/theme';
import { getCurrencyIconStyle } from '#base/utils';

import { HABBICON_POPUP_PRICE, habbiconPopupPriceIconX, habbiconPriceBindings, habbiconPriceRows } from './habbiconPrice';
import { fitHabbiconPriceIcons } from './habbiconTemplate';

/** The least gap to the layer's sides, and how far the popup overlaps the tile's top edge. */
const HORIZONTAL_MARGIN = 4;
const VERTICAL_OFFSET = 2;

/** The action button's green; the next is for removing a favourite. */
const ACTION_COLOR = 0x01a101;
const REMOVE_FAVORITE_COLOR = 0x7a0030;

export interface HabbiconPopupBindingsOptions {
    /** The tile's entry, while the popup is shown. */
    entry: HabbiconEntryModel | undefined;
    mode: HabbiconPopupModeName;
    t: ReturnType<typeof useTranslation>;
    config: Record<string, unknown>;
    onAction: (entry: HabbiconEntryModel, mode: HabbiconPopupModeName) => void;
    onBuy: (entry: HabbiconEntryModel) => void;
}

export const habbiconPopupBindings = ({ entry, mode, t, config, onAction, onBuy }: HabbiconPopupBindingsOptions): TemplateBindings => {
    if (!entry) return { habbicon_item_popup: { visible: false } };

    // The fallback is used for a missing or empty text.
    const localize = (key: string, fallback: string) => {
        const value = t(key, fallback);

        return (value && value.length) ? value : fallback;
    };
    const purchase = (mode === HabbiconPopupMode.PURCHASE);
    const described = purchase || (mode === HabbiconPopupMode.INFO);

    let description = localize('habbicon.popup.desc.not_owned', 'Not owned');

    if (mode === HabbiconPopupMode.INFO) {
        if (entry.owned || entry.favorite) description = localize('generic.owned', 'Owned');
        else if (entry.isReward) description = entry.claimable ? localize('habbicon_reward.claim', 'Claim') : localize('habbicon.popup.desc.locked', 'Locked');
    }

    let actionCaption = localize('habbicon_reward.claim', 'Claim');
    let actionColor = ACTION_COLOR;

    if (mode === HabbiconPopupMode.REMOVE_FAVORITE) {
        actionCaption = localize('habbicon.favourite.remove', 'Remove from favourites');
        actionColor = REMOVE_FAVORITE_COLOR;
    } else if (mode === HabbiconPopupMode.ADD_FAVORITE) {
        actionCaption = localize('habbicon.favourite.add', 'Add to favourites');
    }

    return {
        habbicon_item_popup: { visible: true },
        habbicon_popup_title: { caption: entry.name.length ? entry.name : 'Habbicon' },
        habbicon_popup_description: { visible: described, ...(described && { caption: description }) },
        habbicon_popup_bottom_bar: { visible: purchase },
        habbicon_popup_action_row: { visible: !described },
        habbicon_popup_action_button: {
            ...(!described && { caption: actionCaption, color: actionColor }),
            onPointerTap: () => onAction(entry, mode),
        },
        ...(purchase && habbiconPriceBindings(HABBICON_POPUP_PRICE, entry.priceCredits, entry.priceActivityPoints, getCurrencyIconStyle(entry.activityPointType, config, false))),
        habbicon_popup_buy_button: { onPointerTap: () => onBuy(entry) },
    };
};

/** Fits and centres both price icons and moves their boxes just past the wider amount shown. */
export const arrangeHabbiconPopupPrice = (windows: TemplateWindows, entry: HabbiconEntryModel, config: Record<string, unknown>) => {
    const { find } = windows;

    fitHabbiconPriceIcons(windows, HABBICON_POPUP_PRICE, getCurrencyIconStyle(entry.activityPointType, config, false));

    const x = habbiconPopupPriceIconX(habbiconPriceRows(entry.priceCredits, entry.priceActivityPoints), find(HABBICON_POPUP_PRICE.credits)?.width ?? 0, find(HABBICON_POPUP_PRICE.activityPoints)?.width ?? 0);

    find(HABBICON_POPUP_PRICE.creditsIcon)?.parent?.setX(x);
    find(HABBICON_POPUP_PRICE.activityPointsIcon)?.parent?.setX(x);
};

/**
 * Centres the popup over the tile, kept inside the layer. Returns its rect in the layer, for the
 * outside-press test.
 */
export const placeHabbiconPopup = ({ find }: TemplateWindows, tile: { x: number; y: number; width: number }): TemplateRect | undefined => {
    const layer = find('habbicon_popup_layer');
    const popup = find('habbicon_item_popup');

    if (!layer || !popup) return undefined;

    const maxX = Math.trunc(Math.max(HORIZONTAL_MARGIN, layer.width - popup.width - HORIZONTAL_MARGIN));
    const x = Math.max(HORIZONTAL_MARGIN, Math.min(maxX, Math.trunc(tile.x + ((tile.width - popup.width) * 0.5))));
    const maxY = Math.trunc(Math.max(0, layer.height - popup.height));
    const y = Math.max(0, Math.min(maxY, Math.trunc(tile.y - popup.height + VERTICAL_OFFSET)));

    popup.setX(x);
    popup.setY(y);

    return { x, y, width: popup.width, height: popup.height };
};
