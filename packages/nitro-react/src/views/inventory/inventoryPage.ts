/**
 * What one page of the inventory adds to `inventory_xml` (`IInventoryView`).
 *
 * Every page is a hook the window calls on each render, with whether its page is showing: a hidden
 * page returns nothing, and its models keep what they had. Its bindings and `arrange` name elements
 * by their full path from the window (`inventoryPagePath`), so they can be merged with the window's
 * own.
 */
import type { WindowParams } from '#base/context/system';
import { findTemplateChild, Template, TemplateBindings, TemplateElement, TemplateItem, TemplateWindows } from '#base/theme';

export interface InventoryPage {
    bindings: TemplateBindings;
    /**
     * Shows the window's `loading_container` while the page's list has not arrived, or its
     * `empty_container` while it holds nothing.
     */
    state?: 'loading' | 'empty';
    /** Sizes and moves things once the window is laid out. */
    arrange?: (windows: TemplateWindows) => void;
}

export interface InventoryPageContext {
    /** The page's tab is the selected one. */
    active: boolean;
    /** `habbo-inventory-com`'s templates, for the thumbs a grid clones. */
    templates: Record<string, Template>;
}

export type InventoryPageName = NonNullable<WindowParams<'inventory'>['tab']>;

/** The library every inventory window is built from. */
export const INVENTORY_LIBRARY = 'habbo-inventory-com';

export const inventoryTemplateId = (asset: string) => `${INVENTORY_LIBRARY}/${asset}`;

/** An element's path within a page's window. */
export const inventoryPagePath = (page: InventoryPageName, name?: string) => (name ? `contentArea/${page}/${name}` : `contentArea/${page}`);

/** A thumb's background colour; it is green while unseen. */
export const INVENTORY_THUMB_COLOR = 13421772;
export const INVENTORY_THUMB_COLOR_UNSEEN = 10275685;

/**
 * An element of `inventory_xml` by its `/` path, each name looked up within the last, such as the
 * prototype a page clones.
 */
export const findInventoryElement = (templates: Record<string, Template>, path: string): TemplateElement | undefined => path.split('/').reduce<TemplateElement | undefined>(
    (found, name, index) => findTemplateChild((index === 0) ? (templates[inventoryTemplateId('inventory_xml')]?.elements ?? []) : (found?.children ?? []), name),
    undefined,
);

/** The thumbs' common bindings: the ground colour and the selection `outline`. */
export const inventoryThumbLook = (selected: boolean, unseen: boolean): TemplateBindings => ({
    '#BG_COLOR': { color: unseen ? INVENTORY_THUMB_COLOR_UNSEEN : INVENTORY_THUMB_COLOR },
    outline: { visible: selected },
});

/** The thumbs on one page of a grid. */
export const INVENTORY_GRID_PAGE_SIZE = 200;

/** `int(count / 200 + 1)`, as in Flash, so a full last page is followed by an empty one. */
export const inventoryGridPageCount = (count: number) => Math.trunc((count / INVENTORY_GRID_PAGE_SIZE) + 1);

/** The page count, the page shown (the current one, kept within them) and its thumbs. */
export const inventoryGridPage = <T>(items: readonly T[], currentPage: number) => {
    const pageCount = inventoryGridPageCount(items.length);
    const shownPage = Math.max(0, Math.min(currentPage, pageCount - 1));

    return { pageCount, shownPage, pageItems: items.slice(shownPage * INVENTORY_GRID_PAGE_SIZE, (shownPage + 1) * INVENTORY_GRID_PAGE_SIZE) };
};

/** The colour of the current or hovered page number, and of the others. */
const PAGE_COLOR_CURRENT = 16711680;
const PAGE_COLOR = 0;

export interface InventoryGridPaging {
    count: number;
    current: number;
    hovered: number;
    onPage: (page: number) => void;
    onHover: (page: number, over: boolean) => void;
}

/**
 * One clone of `prototype` per page, numbered from 0. The current page's number is red and
 * underlined, and a hovered one red too. The list clips the underline off, as in Habbo's client.
 */
export const inventoryGridPageItems = (prototype: TemplateElement | undefined, paging: InventoryGridPaging): TemplateItem[] => {
    if (!prototype) return [];

    return Array.from({ length: paging.count }, (unused, index) => ({
        key: `page_${index}`,
        from: prototype,
        bindings: {
            '': {
                onPointerTap: () => paging.onPage(index),
                onPointerOver: () => paging.onHover(index, true),
                onPointerOut: () => paging.onHover(index, false),
            },
            '#PAGE': { caption: String(index), underline: index === paging.current, color: ((index === paging.current) || (index === paging.hovered)) ? PAGE_COLOR_CURRENT : PAGE_COLOR },
        },
    }));
};

/** `loading` until the list arrives, then `empty` while it holds nothing. */
export const inventoryPageState = (listInitialized: boolean, count: number): InventoryPage['state'] => {
    if (!listInitialized) return 'loading';

    return (count > 0) ? undefined : 'empty';
};

/** What an inactive page hook returns. */
export const NO_INVENTORY_PAGE: InventoryPage = { bindings: {} };
