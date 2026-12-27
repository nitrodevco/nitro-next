/**
 * A habbicon's price as two rows, credits and activity points (`*_credits_row`,
 * `*_activity_points_row`). The credits row shows when the price has credits or has no activity
 * points, so a price of neither reads 0. Layouts with `reward_buy_prices` put the reward's two rows
 * side by side in one line instead (`placeHabbiconPriceGroups`).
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

/** `habbicon_view.xml`'s box of the reward's two rows; older layouts have none. */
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
 * Binds the rows to a price's windows. The activity points icon takes `activityPointsIconStyle`
 * whether its row shows or not; the credits icon keeps its layout's style.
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

/** Gaps in the reward's price: from an amount to its icon, and from one row to the next. */
const REWARD_ICON_GAP = 2;
const REWARD_ROW_GAP = 6;

/** One of the rows that show, its icon fitted to its bitmap. */
export interface HabbiconPriceGroup {
    group: Pick<LayoutWindow, 'setX' | 'setWidth'>;
    amount: Pick<LayoutWindow, 'width' | 'height' | 'setY' | 'setFontSize'>;
    icon: Pick<LayoutWindow, 'width' | 'height' | 'setX' | 'setY'>;
}

/**
 * Lays the rows that show side by side in the middle of their box, each amount and icon centred in
 * its height. The font starts at `fontSize` and shrinks while the line is wider than the box.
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

/** In the popup, the gap between the widest amount shown and the icons. */
const POPUP_ICON_GAP = 4;

/**
 * The popup's icon x: past the wider of the amounts that show, so both icons share a column. The
 * amounts are `auto_size` left, so as wide as their text.
 */
export const habbiconPopupPriceIconX = (rows: HabbiconPriceRows, creditsWidth: number, activityPointsWidth: number): number => Math.max(rows.showsCredits ? creditsWidth : 0, rows.showsActivityPoints ? activityPointsWidth : 0) + POPUP_ICON_GAP;
