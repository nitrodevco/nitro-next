/**
 * The page requests of `PagedTableView` as a hook: the rate limiter and the click handlers that feed
 * it.
 *
 * `WiredPagedTable` owns one by itself. A window calls the hook on its own and passes the result to
 * the table (`requests`) when something outside the footer, such as a refresh button or a filter
 * menu, has to go through the same limiter.
 *
 * The clock is only read inside the returned functions, which run from event handlers, and the
 * limiter's fields live in a ref.
 */
import { useEffect, useRef } from 'react';

import { canRequestNewPage, createPageRequestState, markPageLoaded, NO_PAGE, REQUEST_PAGE_RATELIMIT, tryRequestPage } from './wiredPaging';

export interface WiredPageRequestsOptions {
    /** The page being shown, `-1` (`NO_PAGE`) while none has arrived. */
    currentPage: number;
    /** `-1` while no page has arrived. */
    lastPage: number;
    /**
     * Identifies the page data being shown; pass the store's page object. Every change counts as a
     * page displayed, which lets go of the page in flight. Without it only a change of `currentPage`
     * does.
     */
    pageKey?: unknown;
    /** In ms: 200 by default, 190 for the room logs, 280 for the variable holders. */
    ratelimit?: number;
    /** Block the page already in flight for 2000 ms. The room logs turn it off. */
    samePageTimeout?: boolean;
    /**
     * Lets go of the requested page as soon as it is sent when it is the one on screen, so a refresh
     * is only held back by `ratelimit`. `WiredTransactionLogsView` passes `false`, and there a
     * refresh does wait out the 2000 ms.
     */
    pageLoadedOnRequest?: boolean;
    /** Sends the request. Only called once the limiter has let the page through. */
    onRequestPage: (page: number) => void;
}

export interface WiredPageRequests {
    /** For a filter change, which asks with `samePage` false. */
    canRequestNewPage: (samePage: boolean) => boolean;
    /** `true` when the limiter let it through and `onRequestPage` was called. */
    requestPage: (page: number) => boolean;
    requestFirstPage: () => boolean;
    requestPreviousPage: () => boolean;
    requestNextPage: () => boolean;
    requestLastPage: () => boolean;
    /** The current page again. */
    refresh: () => boolean;
    /** The option of the same name, for the page input: a sent request puts the current page back into the field at once. */
    pageLoadedOnRequest: boolean;
}

export const useWiredPageRequests = ({ currentPage, lastPage, pageKey, ratelimit = REQUEST_PAGE_RATELIMIT, samePageTimeout = true, pageLoadedOnRequest = true, onRequestPage }: WiredPageRequestsOptions): WiredPageRequests => {
    const state = useRef(createPageRequestState());

    // A page has been displayed.
    useEffect(() => {
        markPageLoaded(state.current, currentPage);
    }, [ currentPage, pageKey ]);

    const requestPage = (page: number): boolean => {
        if (!tryRequestPage(state.current, page, performance.now(), ratelimit, samePageTimeout)) return false;

        onRequestPage(page);

        if (pageLoadedOnRequest) markPageLoaded(state.current, currentPage);

        return true;
    };

    return {
        canRequestNewPage: samePage => canRequestNewPage(state.current, samePage, performance.now(), ratelimit, samePageTimeout),
        requestPage,
        requestFirstPage: () => requestPage(1),
        requestPreviousPage: () => ((currentPage === NO_PAGE) ? false : requestPage(currentPage - 1)),
        requestNextPage: () => ((currentPage === NO_PAGE) ? false : requestPage(currentPage + 1)),
        requestLastPage: () => ((lastPage === NO_PAGE) ? false : requestPage(lastPage)),
        refresh: () => ((currentPage === NO_PAGE) ? false : requestPage(currentPage)),
        pageLoadedOnRequest,
    };
};
