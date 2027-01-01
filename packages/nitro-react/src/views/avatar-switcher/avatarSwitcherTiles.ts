/** The switcher window's tiles and sizes, apart from how they are drawn. */
import type { IAccountAvatar } from '@nitrodevco/nitro-packets';

import type { TemplateWindows } from '#base/theme';

/** A tile (`avatar_switcher_tile_xml`): its outline, and under that its label. */
export const AVATAR_TILE_HEIGHT = 162;
export const AVATAR_TILE_OUTLINE = { width: 86, height: 132 };
/** What fits across `avatar_grid`. */
const COLUMNS = 4;
/** Rows shown before the grid scrolls. */
const VISIBLE_ROWS = 2;
const SPACING = 8;

/** The gap over `status`, and the one under the window's last piece. */
const STATUS_GAP = 6;
const BOTTOM_GAP = 10;

export type AvatarTileLook = 'avatar' | 'selected' | 'create' | 'empty';

export interface AvatarSwitcherTile {
    look: AvatarTileLook;
    avatar?: IAccountAvatar;
    /** No taller than its outline. */
    short: boolean;
}

/**
 * The avatars, one tile to make another while the account may, then the slots left. Those are short
 * where every tile shows at once and their row begins with one.
 */
export const avatarSwitcherTiles = (avatars: readonly IAccountAvatar[], creatableSlots: number, emptySlots: number, ownName: string): AvatarSwitcherTile[] => {
    const tiles: AvatarSwitcherTile[] = avatars.map(avatar => ({ look: (avatar.name === ownName) ? 'selected' : 'avatar', avatar, short: false }));

    if (creatableSlots > 0) tiles.push({ look: 'create', short: false });

    const allShow = (avatars.length + emptySlots + creatableSlots) <= (COLUMNS * VISIBLE_ROWS);
    const empty = emptySlots + Math.max(0, creatableSlots - 1);

    for (let index = 0; index < empty; index++) {
        const first = tiles[Math.floor(tiles.length / COLUMNS) * COLUMNS];

        tiles.push({ look: 'empty', short: allShow && (!first || (first.look === 'empty')) });
    }

    return tiles;
};

const isLabelled = (tile: AvatarSwitcherTile | undefined) => !!tile && (tile.look !== 'empty');

/** As tall as the rows shown; the last one counts its labels only when it begins with one. */
export const avatarGridHeight = (tiles: readonly AvatarSwitcherTile[]): number => {
    const lastRow = Math.min(Math.ceil(tiles.length / COLUMNS), VISIBLE_ROWS) - 1;
    const above = lastRow * (AVATAR_TILE_HEIGHT + SPACING);

    return above + (isLabelled(tiles[lastRow * COLUMNS]) ? AVATAR_TILE_HEIGHT : AVATAR_TILE_OUTLINE.height);
};

const bottomOf = (window: { y: number; height: number }) => window.y + window.height;

/** Fits the face that shows, and the window to it and to `status` under it. */
export const arrangeAvatarSwitcher = ({ root, find }: TemplateWindows, tiles: readonly AvatarSwitcherTile[]) => {
    const window = root();
    const selection = find('avatar_selection');
    const creation = find('avatar_creation');
    const grid = find('avatar_grid');
    const status = find('status');

    if (!window || !selection || !creation || !grid || !status) return;

    if (tiles.length) {
        grid.setHeight(avatarGridHeight(tiles));
        find('avatar_scrollbar')?.setHeight(grid.height);
        selection.setHeight(bottomOf(grid));
    }

    const details = find('creation_details');
    const nameBox = find('name_box');
    const nameError = find('name_error');
    const footer = find('creation_footer');

    if (details && nameBox && nameError && footer) {
        if (nameError.visible) nameError.setHeight(Math.ceil(nameError.textHeight) + 4);

        footer.setY(bottomOf(nameError.visible ? nameError : nameBox));
        details.setHeight(bottomOf(footer));
        creation.setHeight(bottomOf(details));
    }

    const face = creation.visible ? creation : selection;

    status.setY(bottomOf(face) + STATUS_GAP);

    const contentHeight = face.parent?.height ?? window.height;

    window.setHeight((window.height + (bottomOf(status.visible ? status : face) + BOTTOM_GAP)) - contentHeight);
};
