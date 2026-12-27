import { LayoutWindow, templateTextFontSize, TemplateWindows, themeIconFrame } from '#base/theme';

import { HABBICON_REWARD_PRICE, HABBICON_REWARD_PRICES, HabbiconPriceGroup, HabbiconPriceWindows, placeHabbiconPriceGroups } from './habbiconPrice';

export const HABBICON_VIEW_TEMPLATE = 'habbo-catalog-com/habbicon_view_xml';

export const HABBICON_PURCHASE_CONFIRMATION_TEMPLATE = 'habbo-catalog-com/habbicon_purchase_confirmation_xml';

/** Every window under `window` (itself excluded) whose element has `name`, outermost first - clones included. */
export const findHabbiconWindows = (window: LayoutWindow | undefined, name: string): LayoutWindow[] => {
    const found: LayoutWindow[] = [];
    const walk = (parent: LayoutWindow) => {
        for (const child of parent.children) {
            if (child.element?.name === name) found.push(child);
            else walk(child);
        }
    };

    if (window) walk(window);

    return found;
};

/** Gives the icon the size of its icon set style's bitmap; false while that has not loaded. */
const fitIcon = (icon: LayoutWindow, style: string | undefined): boolean => {
    const frame = style ? themeIconFrame(style) : undefined;

    if (!frame) return false;

    icon.setWidth(frame.width);
    icon.setHeight(frame.height);

    return true;
};

/** Fits the icon, then centres it in its box. */
const fitAndCentreIcon = (icon: LayoutWindow | undefined, style: string | undefined) => {
    if (!icon || !fitIcon(icon, style) || !icon.parent) return;

    icon.setX((icon.parent.width / 2) - (icon.width / 2));
    icon.setY((icon.parent.height / 2) - (icon.height / 2));
};

/**
 * Fits and centres a price's two icons: the credits icon at its layout's style, the activity points
 * icon at the style its binding gives it.
 */
export const fitHabbiconPriceIcons = ({ find }: TemplateWindows, windows: HabbiconPriceWindows, activityPointsIconStyle: number) => {
    const creditsIcon = find(windows.creditsIcon);

    fitAndCentreIcon(creditsIcon, creditsIcon?.element?.style);
    fitAndCentreIcon(find(windows.activityPointsIcon), String(activityPointsIconStyle));
};

/**
 * Lays out the reward's price: in one line where the layout has `reward_buy_prices`, else in the two
 * rows of older layouts.
 */
export const arrangeHabbiconRewardPrices = (windows: TemplateWindows, activityPointsIconStyle: number) => {
    const { find } = windows;
    const { creditsRow, credits, creditsIcon, activityPointsRow, activityPoints, activityPointsIcon } = HABBICON_REWARD_PRICE;
    const box = find(HABBICON_REWARD_PRICES);

    if (!box) {
        fitHabbiconPriceIcons(windows, HABBICON_REWARD_PRICE, activityPointsIconStyle);

        return;
    }

    const groups: HabbiconPriceGroup[] = [];

    for (const [ groupName, amountName, iconName, style ] of [ [ creditsRow, credits, creditsIcon, undefined ], [ activityPointsRow, activityPoints, activityPointsIcon, String(activityPointsIconStyle) ] ] as const) {
        const group = find(groupName);
        const amount = find(amountName);
        const icon = find(iconName);

        if (!group?.visible || !amount || !icon) continue;

        fitIcon(icon, style ?? icon.element?.style);
        groups.push({ group, amount, icon });
    }

    // Both amounts take the credits amount's size in the layout.
    const priceElement = find(credits)?.element;
    const fontSize = priceElement && templateTextFontSize(priceElement);

    if (fontSize) placeHabbiconPriceGroups(box, groups, fontSize);
};

/** Hides a progress bar window's own children, as `HabbiconProgressBarView` is drawn over it. */
export const hideHabbiconProgressBar = (path: string) => ({
    [`${path}/background`]: { visible: false },
    [`${path}/progress`]: { visible: false },
});
