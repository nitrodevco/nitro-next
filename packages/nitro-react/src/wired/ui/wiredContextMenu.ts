/**
 * The options the room's wired put in a user's or a furni's menu (build 140): whose menu is held back for
 * the server's answer and what came of it - `AvatarInfoWidget`'s `maybeSetupMenuView` and `unk_6b848d` -
 * and how wide the menu is, from `UnknownClass_706519.initialize`.
 */
import type { IWiredContextMenuOption } from '@nitrodevco/nitro-packets';

/** The wired menu over a user. */
export interface WiredUserMenu {
    /** The user's room index. */
    index: number;
    options: readonly IWiredContextMenuOption[];
    /** The user's own menu may be opened from it. */
    openMenu: boolean;
}

export interface WiredUserMenuState {
    /** The room index whose menu waits for the server's answer to the click. */
    heldIndex?: number;
    menu?: WiredUserMenu;
}

export const NO_WIRED_USER_MENU: WiredUserMenuState = {};

/** A user was clicked while the room's wired listen for it, or (`undefined`) anything else was. A wired menu already up for that user stays until the answer. */
export const holdWiredUserMenu = (state: WiredUserMenuState, index: number | undefined): WiredUserMenuState => {
    if (index === undefined) return NO_WIRED_USER_MENU;

    return { heldIndex: index, menu: (state.menu?.index === index) ? state.menu : undefined };
};

/**
 * The server's answer to a click: the wired options if there are any, else the user's own menu
 * (`openMenu`) or none at all. One for a user who is no longer selected, or whose menu nothing holds
 * back, changes nothing.
 */
export const answerWiredUserMenu = (state: WiredUserMenuState, answer: { index: number; openMenu: boolean; menu: readonly IWiredContextMenuOption[] }, selectedIndex: number | undefined): WiredUserMenuState => {
    const { index, openMenu, menu } = answer;

    if ((selectedIndex !== index) || ((state.heldIndex !== index) && (state.menu?.index !== index))) return state;

    if (menu.length) return { menu: { index, options: menu, openMenu } };

    return openMenu ? NO_WIRED_USER_MENU : { heldIndex: index };
};

/** The id a furni's menu comes under: a wall item's is its own negated. */
export const wiredFurniMenuId = (objectId: number, isWallItem: boolean): number => (isWallItem ? -objectId : objectId);

const MIN_WIDTH = 107;
const MAX_WIDTH = 198;
const TITLE_GUTTERS = 4;
const LABEL_PADDING = 14;

/** The menu's width: its widest text's, with `scrollbarWidth` more for the rows once they scroll. The texts wrap past the widest it gets. */
export const wiredContextMenuWidth = (titleWidth: number, titleX: number, labelWidths: readonly number[], listX: number, scrollbarWidth = 0): number => {
    const title = Math.ceil(titleWidth) + TITLE_GUTTERS + (titleX * 2);
    const rows = labelWidths.reduce((widest, width) => Math.max(widest, Math.ceil(width) + LABEL_PADDING), 0) + (listX * 2) + scrollbarWidth;

    return Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, Math.max(title, rows)));
};
