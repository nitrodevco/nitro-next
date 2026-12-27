/**
 * Where the furni area menu (a right click on the room lists the furni under the cursor) goes, and
 * how far round the cursor it looks for them, from Habbo's JavaScript client. Pure: the rows, the
 * layout's sizes and the room view's size come in.
 */

/** The list scrolls past this many rows. */
const MAX_ROWS = 8;
/** How far the menu is put beside the cursor, in px. */
const MENU_CURSOR_GAP_X = 12;
/** How far the menu is put above or below the cursor, in px. */
const MENU_CURSOR_GAP_Y = 6;
/** The hit tolerance, in px, as a part of the canvas geometry's scale. */
const HIT_TOLERANCE_PER_SCALE = 0.2;

/** The menu's rect on the room view. */
export interface FurniAreaMenuRect {
    x: number;
    y: number;
    width: number;
    height: number;
}

export interface FurniAreaMenuPlacement {
    rowCount: number;
    /** `furni_row`'s height. */
    rowHeight: number;
    /** The list's `spacing`. */
    spacing: number;
    /** The list's width in the layout. */
    width: number;
    /** The cursor, where the right click was. */
    anchorX: number;
    anchorY: number;
    /** The room view the menu is put in. */
    viewWidth: number;
    viewHeight: number;
}

/**
 * As tall as its first 8 rows, never taller or wider than the room view. Right of the cursor when it
 * fits, else left; above when there is room, else below; never past the view's edges.
 */
export const placeFurniAreaMenu = ({ rowCount, rowHeight, spacing, width, anchorX, anchorY, viewWidth, viewHeight }: FurniAreaMenuPlacement): FurniAreaMenuRect => {
    const shown = Math.min(MAX_ROWS, rowCount);
    const height = Math.min(viewHeight, (shown * rowHeight) + ((shown - 1) * spacing));
    const menuWidth = Math.min(width, viewWidth);
    const right = anchorX + MENU_CURSOR_GAP_X;
    const x = Math.max(0, ((right + menuWidth) <= viewWidth) ? right : (anchorX - menuWidth - MENU_CURSOR_GAP_X));
    const y = Math.max(0, Math.min(viewHeight - height, (anchorY >= (height + MENU_CURSOR_GAP_Y)) ? (anchorY - height - MENU_CURSOR_GAP_Y) : (anchorY + MENU_CURSOR_GAP_Y)));

    return { x, y, width: menuWidth, height };
};

/** 13 px at the normal geometry scale (64), 6 zoomed out (32). */
export const furniAreaMenuHitTolerance = (geometryScale: number) => Math.round(geometryScale * HIT_TOLERANCE_PER_SCALE);
