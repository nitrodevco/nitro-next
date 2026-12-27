/**
 * Where the room tools sit and how much room they take, so that the card naming the room and the
 * chat bar can keep out of their way.
 */
export const ROOM_TOOLS_X = -5;
export const ROOM_TOOLS_BOTTOM = 55;

/** The column is 165 wide with the strip down its left; collapsed, only that strip is left. */
export const ROOM_TOOLS_WIDTH = 165;
export const ROOM_TOOLS_SIDE_BAR_WIDTH = 19;

/** The gap the room-entry card keeps from the column. */
export const ROOM_TOOLS_INFO_MARGIN = 12;

/** How far the tools reach from the left edge. */
export const roomToolsRight = (collapsed: boolean) =>
    ROOM_TOOLS_X + (collapsed ? ROOM_TOOLS_SIDE_BAR_WIDTH : ROOM_TOOLS_WIDTH);
