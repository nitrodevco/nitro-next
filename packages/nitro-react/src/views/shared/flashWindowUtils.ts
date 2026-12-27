/**
 * Flash's window layout helpers (each package's `Util`), one port of each, run on a template's
 * `LayoutWindow`s inside an `arrange`. Where packages differ, the difference is a parameter.
 */
import { LayoutWindow } from '#base/theme';

/**
 * The lowest bottom among the visible children. `inventory.Util` and `roomevents.Util` skip one with
 * no height (`skipEmpty`); the other packages take every visible child.
 */
export const getLowestPoint = (window: LayoutWindow, skipEmpty: boolean = false): number => window.children.reduce((lowest, child) => ((child.visible && (!skipEmpty || (child.height > 0))) ? Math.max(lowest, child.y + child.height) : lowest), 0);

/**
 * The visible children left to right from `x`, `spacing` apart, wrapped onto a new row `rowHeight`
 * lower when the next would pass `width`; a row's first child always fits. `friendlist.Util`'s has
 * no `spacing` or `x`: both are 0.
 */
export const layoutChildrenInArea = (window: LayoutWindow, width: number, rowHeight: number, spacing: number = 0, x: number = 0) => {
    let left = x;
    let top = 0;

    for (const child of window.children) {
        if (!child.visible) continue;

        if ((left > 0) && ((left + child.width) > width)) {
            left = 0;
            top += rowHeight;
        }

        child.setX(left);
        child.setY(top);
        left += child.width + spacing;
    }
};

/** The visible windows one after the other from `x`, `spacing` apart. */
export const moveWindowsToRow = (windows: readonly (LayoutWindow | undefined)[], x: number, spacing: number) => {
    let left = x;

    for (const window of windows) {
        if (!window?.visible) continue;

        window.setX(left);
        left += window.width + spacing;
    }
};

/** The reward row's windows, laid out with `moveWindowsToRow`. */
export const QUEST_REWARD_ROW = [ 'reward_caption_txt', 'reward_amount_txt', 'currency_icon' ] as const;
export const QUEST_REWARD_SPACING = 3;
