/**
 * How wired's cutscene window pages its choices and fits them between its title and the bottom of the
 * screen - build 140's `UnknownClass_3f4bcb` and `UnknownClass_bf5e59`.
 */

/** As many choices show at once without pages; a window with more shows four to a page. */
const MAX_UNPAGED_OPTIONS = 5;
export const WIRED_CUTSCENE_PAGE_SIZE = 4;
export const WIRED_CUTSCENE_OPTION_MIN_HEIGHT = 42;
export const WIRED_CUTSCENE_OPTION_SPACING = 6;

const MAX_WIDTH = 520;
const SCREEN_MARGIN = 32;
/** The window's bottom stays this far above the screen's, or clear of a cinematic's bars. */
const BOTTOM_MARGIN = 80;
const CINEMATIC_BAR_RATIO = 0.12;
const EDGE_MARGIN = 12;

export interface WiredCutscenePage {
    paged: boolean;
    pageCount: number;
    /** The index of the page's first choice, and how many it has. */
    start: number;
    count: number;
}

export const wiredCutscenePage = (optionCount: number, page: number): WiredCutscenePage => {
    if (optionCount <= MAX_UNPAGED_OPTIONS) return { paged: false, pageCount: 1, start: 0, count: optionCount };

    const start = page * WIRED_CUTSCENE_PAGE_SIZE;

    return { paged: true, pageCount: Math.ceil(optionCount / WIRED_CUTSCENE_PAGE_SIZE), start, count: Math.min(WIRED_CUTSCENE_PAGE_SIZE, optionCount - start) };
};

/** A choice as high as its text needs. */
export const wiredCutsceneOptionHeight = (labelHeight: number): number => Math.max(WIRED_CUTSCENE_OPTION_MIN_HEIGHT, labelHeight + 20);

/** The space the choices take under one another. */
export const wiredCutsceneListHeight = (optionHeights: readonly number[]): number => optionHeights.reduce((total, height, index) => total + height + (index ? WIRED_CUTSCENE_OPTION_SPACING : 0), 0);

/** Where the window is across the screen, how wide it is and how high it may be, and where its bottom is, on a desktop this size. */
export const wiredCutsceneBounds = (desktop: { width: number; height: number }, cinematicBars: boolean): { x: number; width: number; maxHeight: number; bottom: number } => {
    const reserved = (cinematicBars ? Math.round(desktop.height * CINEMATIC_BAR_RATIO) : 0) + EDGE_MARGIN;
    const bottom = desktop.height - Math.max(BOTTOM_MARGIN, reserved);

    const width = Math.min(MAX_WIDTH, desktop.width - SCREEN_MARGIN);

    return { x: Math.floor((desktop.width - width) / 2), width, maxHeight: bottom - reserved, bottom };
};
