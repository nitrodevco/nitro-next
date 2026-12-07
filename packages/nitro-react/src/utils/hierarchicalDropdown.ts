/**
 * The model of Habbo's drop-down with sub menus (build 116's `UnknownClass_7dd027`, on the window
 * manager's `hierarchical_dropdown` layout): its option tree (`UnknownClass_dea582`), the way to a
 * value in it, and where its columns go on the desktop.
 *
 * Pure: the rects, the row height and the desktop's size come in.
 */

/** `UnknownClass_dea582`: an entry that is picked, or a branch that opens a column of its own. */
export type HierarchicalOption = HierarchicalLeaf | HierarchicalBranch;

export interface HierarchicalLeaf {
    label: string;
    value: string;
    children?: undefined;
}

export interface HierarchicalBranch {
    label: string;
    value?: undefined;
    children: readonly HierarchicalOption[];
}

export interface HierarchicalRect {
    x: number;
    y: number;
    width: number;
    height: number;
}

interface HierarchicalSize {
    width: number;
    height: number;
}

/** `unk_f69a68`: a column is as wide as the closed drop-down, within these. */
const COLUMN_MIN_WIDTH = 180;
const COLUMN_MAX_WIDTH = 280;
/** `unk_7a9199`: the tallest a column gets before it scrolls. */
const COLUMN_MAX_HEIGHT = 300;
/** `UnknownClass_87fcd7.show`: what the column's border leaves round its list, both sides together. */
export const COLUMN_BORDER = 4;

/** `unk_1ae427`: the options from the root to the one with `value`; `undefined` when none has it. */
export const findHierarchicalPath = (options: readonly HierarchicalOption[], value: string): readonly HierarchicalOption[] | undefined => {
    for (const option of options) {
        if (!option.children) {
            if (option.value === value) return [ option ];

            continue;
        }

        const path = findHierarchicalPath(option.children, value);

        if (path) return [ option, ...path ];
    }

    return undefined;
};

/** `updateCaption`: the picked option named with the branches it is in. */
export const hierarchicalCaption = (options: readonly HierarchicalOption[], value: string): string => (findHierarchicalPath(options, value) ?? []).map(option => option.label).join(' > ');

/** `unk_f69a68` and `UnknownClass_87fcd7.show`: a column's size for its rows. */
const columnSize = (rowCount: number, rowHeight: number, dropdownWidth: number, desktop: HierarchicalSize): HierarchicalSize => ({
    width: Math.min(desktop.width, Math.max(COLUMN_MIN_WIDTH, Math.min(COLUMN_MAX_WIDTH, dropdownWidth))),
    height: Math.min(rowCount * rowHeight, Math.max(rowHeight, Math.min(COLUMN_MAX_HEIGHT, desktop.height) - COLUMN_BORDER)) + COLUMN_BORDER,
});

/** `open`: the first column under the closed drop-down, or above it when it does not fit there. */
export const placeHierarchicalRoot = (dropdown: HierarchicalRect, rowCount: number, rowHeight: number, desktop: HierarchicalSize): HierarchicalRect => {
    const { width, height } = columnSize(rowCount, rowHeight, dropdown.width, desktop);
    const below = dropdown.y + dropdown.height;

    return {
        x: Math.max(0, Math.min(dropdown.x, desktop.width - width)),
        y: Math.max(0, ((below + height) > desktop.height) ? (dropdown.y - height) : below),
        width,
        height,
    };
};

/**
 * `expand`: a branch's column beside the one its row is in, sharing a pixel of border with it - on
 * the right, or on the left when it does not fit there - with its first row level with the branch's.
 */
export const placeHierarchicalBranch = (parent: HierarchicalRect, branchY: number, rowCount: number, rowHeight: number, dropdownWidth: number, desktop: HierarchicalSize): HierarchicalRect => {
    const { width, height } = columnSize(rowCount, rowHeight, dropdownWidth, desktop);
    const right = parent.x + parent.width - 1;

    return {
        x: Math.max(0, ((right + width) > desktop.width) ? (parent.x - width + 1) : right),
        y: Math.max(0, Math.min(branchY - (COLUMN_BORDER / 2), desktop.height - height)),
        width,
        height,
    };
};
