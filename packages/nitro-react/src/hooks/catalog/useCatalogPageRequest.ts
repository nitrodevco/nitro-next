import { CatalogPageRequestType, CatalogRequestedPageUtilities, ICatalogNode, ICatalogRequestedPage } from '@nitrodevco/nitro-api';
import { useEffect, useRef } from 'react';

import { applyRoomAdExtension, NEW_ADDITIONS_CATALOG_PAGE, takeCatalogNewAdditions } from '#base/commands';
import { getCatalogWindowName, useCatalogActions, useCatalogRootNode, useCatalogStore, useCatalogStoreApi, useCatalogType } from '#base/context/catalog';
import { useWebSocketContext } from '#base/context/communication';
import { useWindowParams } from '#base/context/system';

import { useWindowVisibility } from '../system';
import { useCatalogNavigation } from './useCatalogNavigation';

/**
 * Acts on the catalogue window's params: a `pageId`, `pageName` or `offerId` passed to `showWindow`
 * (or a catalogue link) is opened once the window is up and the index is in, then cleared. Each new
 * index first shows its first tab; with nothing requested its new additions then open, or the front
 * page loads. A window shown again with a page open stays on it, asking for nothing, as on the live
 * Habbo.
 */
export const useCatalogPageRequest = () => {
    const windowName = getCatalogWindowName(useCatalogType());
    const { isWindowVisible } = useWindowVisibility(windowName);
    const rootNode = useCatalogRootNode();
    const activeNodes = useCatalogStore(x => x.activeNodes);
    const requestedPage = useCatalogStore(x => x.requestedPage);
    const { showIndex, loadFrontPage, openPageById, openPageByName, openPageByOfferId } = useCatalogNavigation();
    // The index whose first tab was shown: once per index that comes in.
    const shownIndex = useRef<ICatalogNode>(undefined);
    const { setRequestedPage } = useCatalogActions();
    const store = useCatalogStoreApi();
    const { send } = useWebSocketContext();

    const params = useWindowParams(windowName);

    useEffect(() => {
        let requestedPage: ICatalogRequestedPage | undefined;

        if (params.pageId !== undefined) {
            requestedPage = CatalogRequestedPageUtilities.getForPageId(params.pageId);
        }

        if (params.pageName !== undefined) {
            requestedPage = CatalogRequestedPageUtilities.getForPageName(params.pageName);
        }

        if (params.offerId !== undefined) {
            requestedPage = (params.pageId !== undefined) ? { ...CatalogRequestedPageUtilities.getForPageId(params.pageId), offerId: params.offerId } : CatalogRequestedPageUtilities.getForOfferId(params.offerId);
        }

        // The purchase data is written before the page opens.
        if (params.roomAdExtension) applyRoomAdExtension(send, store, params.roomAdExtension);

        if (!requestedPage) return;

        setRequestedPage(requestedPage);
    }, [ params ]);

    useEffect(() => {
        if (!isWindowVisible || !rootNode || !requestedPage) return;

        const newIndex = (shownIndex.current !== rootNode);

        if (newIndex) {
            shownIndex.current = rootNode;

            showIndex();
        }

        switch (requestedPage.type) {
            case CatalogPageRequestType.None: {
                // The front page loads after a new index; in a window shown again only when nothing
                // is open yet. Not tested on `activePage`: a requested page is still on its way from
                // the server when the request is cleared, and the front page would replace it.
                if (!newIndex && activeNodes.length) return;

                if (newIndex && takeCatalogNewAdditions(send, store)) openPageByName(NEW_ADDITIONS_CATALOG_PAGE);
                else loadFrontPage();

                return;
            }
            case CatalogPageRequestType.PageId: {
                if (requestedPage.pageId !== undefined) openPageById(requestedPage.pageId, requestedPage.offerId);
                setRequestedPage(CatalogRequestedPageUtilities.getEmpty());
                return;
            }
            case CatalogPageRequestType.PageName: {
                if (requestedPage.pageName !== undefined) openPageByName(requestedPage.pageName);
                setRequestedPage(CatalogRequestedPageUtilities.getEmpty());
                return;
            }
            case CatalogPageRequestType.OfferId: {
                if (requestedPage.offerId !== undefined) openPageByOfferId(requestedPage.offerId);
                setRequestedPage(CatalogRequestedPageUtilities.getEmpty());
                return;
            }
        }
    }, [ isWindowVisible, rootNode, requestedPage ]);
};
