/**
 * How the wired menu over a user or a furni fits its texts - build 140's `UnknownClass_706519.initialize`
 * and its rows' `UnknownClass_0efbc4.resizeToWidth`.
 */
import type { LayoutWindow, TemplateElement, TemplateWindows } from '#base/theme';
import { wiredContextMenuWidth } from '#base/wired/ui';

const MAX_LIST_HEIGHT = 360;
const MIN_LIST_TOP = 28;
const TITLE_GAP = 5;
const BOTTOM_MARGIN = 22;
const ROW_MIN_HEIGHT = 26;

const findIn = (window: LayoutWindow, name: string): LayoutWindow | undefined => {
    for (const child of window.children) {
        const found = (child.element?.name === name) ? child : findIn(child, name);

        if (found) return found;
    }

    return undefined;
};

/** `UnknownClass_0efbc4.resizeToWidth`: the row as high as its wrapped label needs. */
const resizeRow = (row: LayoutWindow, width: number): number => {
    const button = findIn(row, 'button');
    const label = findIn(row, 'label');

    row.setWidth(width);
    button?.setWidth(width + 6);
    label?.setX(8);
    label?.setWidth(width - 10);
    row.setHeight(Math.max(ROW_MIN_HEIGHT, (label?.height ?? 0) + 10) + 1);
    button?.setHeight(row.height + 9);

    return row.height;
};

/** The menu fitted to its texts, as `initialize` leaves it. `lineWidth` is a text's width unwrapped. */
export const arrangeWiredContextMenu = ({ find }: TemplateWindows, title: string, labels: readonly string[], lineWidth: (element: TemplateElement, text: string) => number): void => {
    const border = find('border');
    const titleText = find('title');
    const items = find('items');

    if (!border || !titleText || !items) return;

    const rows = items.listItems;
    const widthOf = (window: LayoutWindow | undefined, text: string) => (window?.element ? lineWidth(window.element, text) : 0);
    const titleWidth = widthOf(titleText, title);
    const labelWidths = rows.map((row, index) => widthOf(findIn(row, 'label'), labels[index] ?? ''));
    const scrollbarWidth = items.children.find(child => child.element?.name === '_SCROLLBAR')?.width ?? 0;

    const resize = (extraWidth: number): number => {
        border.setWidth(wiredContextMenuWidth(titleWidth, titleText.x, labelWidths, items.x, extraWidth));
        items.setWidth(border.width - (items.x * 2));

        return rows.reduce((height, row) => height + resizeRow(row, items.width - extraWidth), 0);
    };

    let height = resize(0);

    if (height > MAX_LIST_HEIGHT) height = resize(scrollbarWidth);

    items.setHeight(Math.min(MAX_LIST_HEIGHT, height));
    items.setY(Math.max(MIN_LIST_TOP, titleText.y + titleText.height + TITLE_GAP));
    find('title_separator')?.setY(items.y - 1);
    border.setHeight(items.y + items.height + BOTTOM_MARGIN);
};
