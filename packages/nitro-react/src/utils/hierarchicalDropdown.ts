/**
 * The drop-down with sub menus' model (`hierarchical_dropdown` layout): its option tree, the way to
 * a value in it, and where its columns go on the desktop. Pure: the rects, row height and desktop
 * size come in.
 */

/** A leaf is picked; a branch opens a column of its own. */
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

/** A column is as wide as the closed drop-down, within these. */
const COLUMN_MIN_WIDTH = 180;
const COLUMN_MAX_WIDTH = 280;
/** The tallest a column gets before it scrolls. */
const COLUMN_MAX_HEIGHT = 300;
/** What the column's border leaves round its list, both sides together. */
export const COLUMN_BORDER = 4;

/** The options from the root to the one with `value`; `undefined` when none has it. */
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

/** The picked option named with the branches it is in. */
export const hierarchicalCaption = (options: readonly HierarchicalOption[], value: string): string => (findHierarchicalPath(options, value) ?? []).map(option => option.label).join(' > ');

const columnSize = (rowCount: number, rowHeight: number, dropdownWidth: number, desktop: HierarchicalSize): HierarchicalSize => ({
    width: Math.min(desktop.width, Math.max(COLUMN_MIN_WIDTH, Math.min(COLUMN_MAX_WIDTH, dropdownWidth))),
    height: Math.min(rowCount * rowHeight, Math.max(rowHeight, Math.min(COLUMN_MAX_HEIGHT, desktop.height) - COLUMN_BORDER)) + COLUMN_BORDER,
});

/** Under the closed drop-down, or above it when it does not fit there. */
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
 * Beside the parent column, sharing a pixel of border: on the right, or the left when it does not
 * fit, with its first row level with the branch's.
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
