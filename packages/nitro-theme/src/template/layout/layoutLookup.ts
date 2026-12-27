import type { LayoutWindow } from './LayoutWindow';
import { ListWindow } from './ListWindow';

/** A direct child by its element's name. */
export const getLayoutChildByName = (window: LayoutWindow | undefined, name: string): LayoutWindow | undefined => window?.children.find(child => child.element?.name === name);

/**
 * `findChildByName`: every direct child first, then each child's subtree in turn (not depth-first),
 * so a nearer window wins.
 */
export const findLayoutChildByName = (window: LayoutWindow, name: string): LayoutWindow | undefined => getLayoutChildByName(window, name)
    ?? window.children.reduce<LayoutWindow | undefined>((found, child) => found ?? findLayoutChildByName(child, name), undefined);

/**
 * A list's or grid's items are its `_CONTAINER`'s children, any other window's its own; none without
 * a window.
 */
export const getLayoutListItems = (window: LayoutWindow | undefined): readonly LayoutWindow[] => {
    if (!window) return [];

    return (window instanceof ListWindow) ? window.container.children : window.children;
};
