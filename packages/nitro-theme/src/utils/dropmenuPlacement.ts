/**
 * Where Flash puts a drop menu's expanded view and how tall it is (`DropBaseController`): the menu's
 * rectangle grown to the items plus padding, moved back onto the screen and, if too tall, cut to the
 * desktop's height less 30 at y 30, where the list scrolls. `anchor` is the closed menu's
 * `getGlobalRect`, `itemsHeight` the items' summed height, both in screen pixels. Draw the result
 * with `Dropmenu expanded`.
 *
 * The top and left corrections are Flash's as written: a menu above or left of the desktop is pushed
 * further out. Nothing opens there in practice, so they are kept.
 */

/** The padding item (1x3) under the items. */
export const DROPMENU_EXPANDED_PADDING_ITEM_HEIGHT = 3;
/** Added to the view's height, and the list's margin in it. */
export const DROPMENU_EXPANDED_MARGIN = 4;
/** A menu taller than the desktop minus this is cut to it and put at this y. */
const EXPANDED_DESKTOP_MARGIN = 30;

export interface ExpandedDropmenuPlacement {
    x: number;
    y: number;
    height: number;
    /** Only when the items do not fit and scroll. */
    listHeight?: number;
}

export const placeExpandedDropmenu = (anchor: { x: number; y: number; width: number; height: number }, itemsHeight: number, desktop: { width: number; height: number }): ExpandedDropmenuPlacement => {
    const fullHeight = Math.max(anchor.height, itemsHeight + DROPMENU_EXPANDED_PADDING_ITEM_HEIGHT + DROPMENU_EXPANDED_MARGIN);
    let { x, y } = anchor;
    let height = fullHeight;

    if ((y + height) > desktop.height) y += desktop.height - (y + height);
    else if (y < 0) y += y;

    if (x < 0) x += x;
    else if ((x + anchor.width) > desktop.width) x += desktop.width - (x + anchor.width);

    if (height > (desktop.height - EXPANDED_DESKTOP_MARGIN)) {
        height = desktop.height - EXPANDED_DESKTOP_MARGIN;
        y = EXPANDED_DESKTOP_MARGIN;
    }

    return { x, y, height, listHeight: (height < fullHeight) ? (height - DROPMENU_EXPANDED_MARGIN) : undefined };
};
