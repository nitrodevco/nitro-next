import { LayoutWindow, templateTextFontSize, TemplateWindows, themeIconFrame } from '#base/theme';

import { HABBICON_REWARD_PRICE, HABBICON_REWARD_PRICES, HabbiconPriceGroup, HabbiconPriceWindows, placeHabbiconPriceGroups } from './habbiconPrice';

/** `HabbiconView`'s layout: `getAssetByName("habbicon_view_xml")`. */
export const HABBICON_VIEW_TEMPLATE = 'habbo-catalog-com/habbicon_view_xml';

/** `HabbiconPurchaseConfirmationView`'s layout: `getAssetByName("habbicon_purchase_confirmation_xml")`. */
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

/** `IconController.fitToSize`: the icon takes the size of its icon set style's bitmap; false while that has not loaded. */
const fitIcon = (icon: LayoutWindow, style: string | undefined): boolean => {
    const frame = style ? themeIconFrame(style) : undefined;

    if (!frame) return false;

    icon.setWidth(frame.width);
    icon.setHeight(frame.height);

    return true;
};

/** `fitToSize`, then `center`: the middle of its box (`x = parent.width / 2 - width / 2`, made an int). */
const fitAndCentreIcon = (icon: LayoutWindow | undefined, style: string | undefined) => {
    if (!icon || !fitIcon(icon, style) || !icon.parent) return;

    icon.setX((icon.parent.width / 2) - (icon.width / 2));
    icon.setY((icon.parent.height / 2) - (icon.height / 2));
};

/**
 * A price's two icons fitted and centred, as `updatePrice` and its kin leave them: the credits icon
 * at its layout's style, the activity points icon at the style its binding gives it.
 */
export const fitHabbiconPriceIcons = ({ find }: TemplateWindows, windows: HabbiconPriceWindows, activityPointsIconStyle: number) => {
    const creditsIcon = find(windows.creditsIcon);

    fitAndCentreIcon(creditsIcon, creditsIcon?.element?.style);
    fitAndCentreIcon(find(windows.activityPointsIcon), String(activityPointsIconStyle));
};

/**
 * The reward's price laid out as `HabbiconRewardPanelView.refresh` does it: in one line where the
 * layout has build 137's box for it, else in the two rows of the layouts before it.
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

    // The credits amount's size in the layout, for both (`HabbiconRewardPanelView`'s constructor).
    const priceElement = find(credits)?.element;
    const fontSize = priceElement && templateTextFontSize(priceElement);

    if (fontSize) placeHabbiconPriceGroups(box, groups, fontSize);
};

/** The bindings that hide a progress bar window's own children, for `HabbiconProgressBarView` drawn over it. */
export const hideHabbiconProgressBar = (path: string) => ({
    [`${path}/background`]: { visible: false },
    [`${path}/progress`]: { visible: false },
});
