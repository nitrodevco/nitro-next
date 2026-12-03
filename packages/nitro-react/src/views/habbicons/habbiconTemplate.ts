import { LayoutWindow, TemplateWindows, themeIconFrame } from '#base/theme';

import { HabbiconPriceWindows } from './habbiconPrice';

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

/**
 * `IconController.fitToSize`, then `center`: the icon takes the size of its icon set style's
 * bitmap, and goes to the middle of its box (`x = parent.width / 2 - width / 2`, made an int).
 */
const fitAndCentreIcon = (icon: LayoutWindow | undefined, style: string | undefined) => {
    const frame = (icon && style) ? themeIconFrame(style) : undefined;

    if (!icon || !frame) return;

    icon.setWidth(frame.width);
    icon.setHeight(frame.height);

    if (!icon.parent) return;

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

/** The bindings that hide a progress bar window's own children, for `HabbiconProgressBarView` drawn over it. */
export const hideHabbiconProgressBar = (path: string) => ({
    [`${path}/background`]: { visible: false },
    [`${path}/progress`]: { visible: false },
});
