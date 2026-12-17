/**
 * A habbicon's price as build 128 shows it: two rows, one above the other, where build 116 wrote
 * the whole price into one amount beside one currency icon (`formatPrice`: `120c + 5`) -
 * `HabbiconPurchaseConfirmationView.updatePrice`, `HabbiconRewardPanelView.refresh` and
 * `HabbiconPopupController.configurePopup`:
 *
 * - the credits row (`*_credits_row`): `max(0, credits)` beside the layout's own credits icon,
 *   shown when the price has credits or has no activity points, so a price of neither reads 0;
 * - the activity points row (`*_activity_points_row`): `max(0, activityPoints)` beside the icon
 *   of the price's activity point type (`getIconStyleFor`), shown when it has activity points.
 *
 * Each icon is fitted to its own size and centred in its box (`fitToSize`, `center`), which the
 * views do in their `arrange` (`fitHabbiconPriceIcons`). Build 137 puts the reward's two rows side by
 * side in one line instead (`placeHabbiconPriceGroups`).
 */
import type { LayoutWindow, TemplateBindings } from '#base/theme';

/** The windows of one price, by the names its layout gives them. */
export interface HabbiconPriceWindows {
    creditsRow: string;
    credits: string;
    creditsIcon: string;
    activityPointsRow: string;
    activityPoints: string;
    activityPointsIcon: string;
}

/** `habbicon_purchase_confirmation.xml`'s `price_line`. */
export const HABBICON_CONFIRMATION_PRICE: HabbiconPriceWindows = {
    creditsRow: 'price_credits_row',
    credits: 'price_amount',
    creditsIcon: 'price_icon',
    activityPointsRow: 'price_activity_points_row',
    activityPoints: 'price_activity_points_amount',
    activityPointsIcon: 'price_activity_points_icon',
};

/** `habbicon_view.xml`'s box of the reward's two rows, from build 137 on; a layout before it has none. */
export const HABBICON_REWARD_PRICES = 'reward_buy_prices';

/** `habbicon_view.xml`'s `reward_buy_container`. */
export const HABBICON_REWARD_PRICE: HabbiconPriceWindows = {
    creditsRow: 'reward_buy_credits_row',
    credits: 'reward_buy_price',
    creditsIcon: 'reward_buy_currency_icon',
    activityPointsRow: 'reward_buy_activity_points_row',
    activityPoints: 'reward_buy_activity_points',
    activityPointsIcon: 'reward_buy_activity_points_icon',
};

/** `habbicon_view.xml`'s `habbicon_popup_bottom_bar`. */
export const HABBICON_POPUP_PRICE: HabbiconPriceWindows = {
    creditsRow: 'habbicon_popup_credits_row',
    credits: 'habbicon_popup_price',
    creditsIcon: 'habbicon_popup_currency_icon',
    activityPointsRow: 'habbicon_popup_activity_points_row',
    activityPoints: 'habbicon_popup_activity_points',
    activityPointsIcon: 'habbicon_popup_activity_points_icon',
};

/** What the two rows show. */
export interface HabbiconPriceRows {
    showsCredits: boolean;
    credits: string;
    showsActivityPoints: boolean;
    activityPoints: string;
}

/** The rows of a price of `credits` and `activityPoints`. */
export const habbiconPriceRows = (credits: number, activityPoints: number): HabbiconPriceRows => ({
    showsCredits: (credits > 0) || (activityPoints <= 0),
    credits: Math.max(0, credits).toString(),
    showsActivityPoints: activityPoints > 0,
    activityPoints: Math.max(0, activityPoints).toString(),
});

/**
 * The rows bound to a price's windows; `activityPointsIconStyle` is the icon set style of the price's
 * activity point type, which the activity points icon takes whether its row shows or not. The
 * credits icon keeps its layout's style.
 */
export const habbiconPriceBindings = (windows: HabbiconPriceWindows, credits: number, activityPoints: number, activityPointsIconStyle: number): TemplateBindings => {
    const rows = habbiconPriceRows(credits, activityPoints);

    return {
        [windows.creditsRow]: { visible: rows.showsCredits },
        [windows.credits]: { caption: rows.credits },
        [windows.activityPointsRow]: { visible: rows.showsActivityPoints },
        [windows.activityPoints]: { caption: rows.activityPoints },
        [windows.activityPointsIcon]: { style: String(activityPointsIconStyle) },
    };
};

/** `HabbiconRewardPanelView`'s gaps: from an amount to its icon, and from one row to the next. */
const REWARD_ICON_GAP = 2;
const REWARD_ROW_GAP = 6;

/** One of the rows that show, its icon fitted to its bitmap. */
export interface HabbiconPriceGroup {
    group: Pick<LayoutWindow, 'setX' | 'setWidth'>;
    amount: Pick<LayoutWindow, 'width' | 'height' | 'setY' | 'setFontSize'>;
    icon: Pick<LayoutWindow, 'width' | 'height' | 'setX' | 'setY'>;
}

/**
 * Build 137's `HabbiconRewardPanelView.refresh` for the price: the rows that show go side by side in
 * the middle of their box, each an amount and its icon centred in the box's height. The amounts start
 * at the layout's `fontSize`, a size smaller for as long as the line is wider than the box.
 */
export const placeHabbiconPriceGroups = (box: { width: number; height: number }, groups: readonly HabbiconPriceGroup[], fontSize: number) => {
    let size = fontSize;
    let total: number;

    do {
        total = REWARD_ROW_GAP * (groups.length - 1);

        for (const { amount, icon } of groups) {
            amount.setFontSize(size);
            total += amount.width + REWARD_ICON_GAP + icon.width;
        }
    } while ((total > box.width) && (--size > 0));

    let x = Math.round((box.width - total) / 2);

    for (const { group, amount, icon } of groups) {
        const iconX = amount.width + REWARD_ICON_GAP;

        amount.setY(Math.round((box.height - amount.height) / 2));
        icon.setX(iconX);
        icon.setY(Math.round((box.height - icon.height) / 2));
        group.setX(x);
        group.setWidth(iconX + icon.width);
        x += iconX + icon.width + REWARD_ROW_GAP;
    }
};

/** `HabbiconPopupController.configurePopup`'s gap between the widest amount shown and the icons. */
const POPUP_ICON_GAP = 4;

/**
 * The popup's icon boxes' x: 4 past the wider of the amounts that show (each `auto_size` left, so
 * as wide as its text), both icons in one column.
 */
export const habbiconPopupPriceIconX = (rows: HabbiconPriceRows, creditsWidth: number, activityPointsWidth: number): number => Math.max(rows.showsCredits ? creditsWidth : 0, rows.showsActivityPoints ? activityPointsWidth : 0) + POPUP_ICON_GAP;
