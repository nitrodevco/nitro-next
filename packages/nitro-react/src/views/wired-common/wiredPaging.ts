/**
 * The arithmetic of `PagedTableView`, free of React: the last page, the clamping of a typed page
 * number, the split of the paging text around `%page%`, and the request rate limiter.
 *
 * Time is never read here; every function that needs "now" takes it as an argument.
 */

/** The default gap between two page requests, in ms. */
export const REQUEST_PAGE_RATELIMIT = 200;

/** How long the page already in flight stays blocked, in ms. */
export const REQUEST_SAME_PAGE_TIMEOUT = 2000;

/** The current page, last page and total entries while no page has arrived. */
export const NO_PAGE = -1;

/** Truncated to an integer; an empty result still has a page 1. */
export const calculateLastPage = (totalEntries: number, pageSize: number): number => {
    if (totalEntries < 0 || pageSize <= 0) return NO_PAGE;

    return Math.trunc((Math.max(totalEntries - 1, 0) / pageSize) + 1);
};

export const restrictPageInput = (text: string): string => text.replace(/[^0-9]/g, '');

/** An empty field is 0. */
export const parseInputPage = (text: string): number => {
    const typed = Number.parseInt(text, 10);

    return Number.isFinite(typed) ? typed : 0;
};

/**
 * Below 1 becomes 1, above the last page becomes the last page. Flash writes the number back into
 * the field only when it had to clamp it, so the caller compares the result with what it passed in.
 */
export const clampInputPage = (page: number, lastPage: number): number => {
    if (page < 1) return 1;
    if (page > lastPage) return lastPage;

    return page;
};

export interface WiredPagingText {
    /** `pagina_text_start`: everything before `%page%`, with the entries token filled in. */
    start: string;
    /** `pagina_text_end`: everything after `%page%`, with `%page_count%` filled in. */
    end: string;
}

/**
 * The text is split on `%page%`, where the input field stands, and only used when that leaves
 * exactly two halves. `entriesToken` is `%entries_count%`; `WiredTransactionLogsView` spells it
 * `%transaction_count%`.
 */
export const splitPagingText = (text: string, totalEntries: number, lastPage: number, entriesToken: string = '%entries_count%'): WiredPagingText | null => {
    const halves = text.split('%page%');

    if (halves.length !== 2) return null;

    return {
        start: halves[0].replace(entriesToken, String(totalEntries)),
        end: halves[1].replace('%page_count%', String(lastPage)),
    };
};

/** The page asked for last and when it was asked. */
export interface WiredPageRequestState {
    requestedPage: number;
    lastRequestTime: number;
}

export const createPageRequestState = (): WiredPageRequestState => ({ requestedPage: NO_PAGE, lastRequestTime: 0 });

/**
 * Nothing within `ratelimit` ms of the last request and, with the same-page timeout on, not the page
 * already in flight within `REQUEST_SAME_PAGE_TIMEOUT`.
 */
export const canRequestNewPage = (state: WiredPageRequestState, samePage: boolean, now: number, ratelimit: number, samePageTimeout: boolean): boolean => {
    if (state.lastRequestTime > (now - ratelimit)) return false;
    if (samePageTimeout && samePage && (state.lastRequestTime > (now - REQUEST_SAME_PAGE_TIMEOUT))) return false;

    return true;
};

/** Checks the limiter and records the request. `true` when the request may be sent. */
export const tryRequestPage = (state: WiredPageRequestState, page: number, now: number, ratelimit: number, samePageTimeout: boolean): boolean => {
    if (!canRequestNewPage(state, page === state.requestedPage, now, ratelimit, samePageTimeout)) return false;

    state.requestedPage = page;
    state.lastRequestTime = now;

    return true;
};

/** The page in flight has arrived. */
export const markPageLoaded = (state: WiredPageRequestState, currentPage: number): void => {
    if (currentPage === state.requestedPage) state.requestedPage = NO_PAGE;
};
