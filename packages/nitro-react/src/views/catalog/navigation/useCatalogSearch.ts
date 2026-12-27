/**
 * The catalogue search: 300 ms after the text changes, the matching pages for the navigation list
 * and the matching offers as a search page. A furni matches by its name, its original name or its
 * product's name. In the builders club catalogue only one available to it can match, found by its
 * builders club offer, and one it has no offer for still matches the pages of its furni line.
 * Flash's own input timing (50 ms after a key once the text is three long, or on Enter) is not
 * copied.
 *
 * When the furniture names change, a shown search page is searched again at once, keeping its
 * selected offer. One whose names changed while the catalogue was hidden is searched again as it
 * shows; otherwise reopening searches nothing.
 */
import { CatalogTypeEnum, ICatalogNode, ICatalogPageLocalization, ICatalogSearchNode, IFurnitureData, IPurchasableOffer } from '@nitrodevco/nitro-api';
import { useEffect, useRef } from 'react';

import { showCatalogPage } from '#base/commands';
import { CatalogPage, useCatalogActions, useCatalogRootNode, useCatalogStore, useCatalogStoreApi, useCatalogType } from '#base/context/catalog';
import { useSystemStore } from '#base/context/system';
import { useCatalogOfferActions } from '#base/hooks';
import { getOfferProduct, isPrivateMarketplacePageId, isTurkishName, searchLowerCase } from '#base/utils';

/** The search stops at this many offers. */
const MAX_SEARCH_RESULTS = 400;

/**
 * The search page's images and header text, which reads the parameters the search registers
 * (`searchParameters`).
 */
const SEARCH_PAGE_LOCALIZATION: ICatalogPageLocalization = {
    imageDatas: [ 'catalog_header_roombuilder', 'credits_v3_teaser' ],
    textDatas: [ '${catalog.search.results}' ],
};

/** A visible page of the server's, or a private marketplace page. */
const isSearchPage = (node: ICatalogNode) => node.visible && ((node.pageId > 0) || isPrivateMarketplacePageId(node.pageId));

const isSearchMatch = (search: string, furniLines: string[], matchedPageIds: Set<number>, node: ICatalogNode) => {
    if (matchedPageIds.has(node.pageId)) return true;

    const hayStack = [ node.pageName, node.localization ].join(' ').toLowerCase().replace(/[\s_-]+/gi, '');

    if (hayStack.indexOf(search) > -1) return true;

    return furniLines.some(furniLine => hayStack.indexOf(furniLine) >= 0);
};

const includeVisibleSubtree = (node: ICatalogNode, marked: Set<ICatalogNode>) => {
    if (isSearchPage(node)) marked.add(node);

    for (const child of node.children) includeVisibleSubtree(child, marked);
};

/**
 * A visible page matches when it holds a matching offer, or its name and localization contain the
 * needle or a matching furni line. A match brings its whole visible subtree, and a page with a match
 * under it comes too. The index root is never a result of its own: it is where the walk starts, and
 * its page id is whatever the server writes.
 */
const markSearchNodes = (search: string, furniLines: string[], matchedPageIds: Set<number>, node: ICatalogNode, marked: Set<ICatalogNode>, isRoot: boolean): boolean => {
    const isPage = !isRoot && isSearchPage(node);

    if (isPage && isSearchMatch(search, furniLines, matchedPageIds, node)) {
        includeVisibleSubtree(node, marked);

        return true;
    }

    let childMatched = false;

    for (const child of node.children) {
        if (markSearchNodes(search, furniLines, matchedPageIds, child, marked, false)) childMatched = true;
    }

    if (isPage && childMatched) marked.add(node);

    return childMatched;
};

/**
 * The marked pages in tree order, each a level below the nearest marked page above it (a tab at 2),
 * so a page whose parents are not results moves up to their level. The row is drawn at that depth,
 * not the node's own.
 */
const addSearchNodesToList = (node: ICatalogNode, marked: Set<ICatalogNode>, depth: number, rows: ICatalogSearchNode[]) => {
    for (const child of node.children) {
        if (child.visible && marked.has(child)) {
            rows.push({ node: child, depth: depth + 1 });
            addSearchNodesToList(child, marked, depth + 1, rows);
        } else {
            addSearchNodesToList(child, marked, depth, rows);
        }
    }
};

const addSearchTerm = (terms: string[], term: string) => {
    const normalized = term.toLocaleLowerCase();

    if (normalized.length && !terms.includes(normalized)) terms.push(normalized);
};

/**
 * The furni's shown name, its original name when that differs, and its product's name. A Turkish
 * shown name is matched with the Turkish needle instead, and then the original name is always a
 * term.
 */
const getSearchEntry = (furnitureData: IFurnitureData, productName: string) => {
    const terms: string[] = [];
    const name = furnitureData.localizedName;
    const isTurkish = isTurkishName(furnitureData.nameLanguage);

    if (!isTurkish) addSearchTerm(terms, name);

    if (isTurkish || (furnitureData.originalName !== name)) addSearchTerm(terms, furnitureData.originalName);

    addSearchTerm(terms, productName);

    return { terms, turkishName: isTurkish ? searchLowerCase(name, 'tr') : '' };
};

/** The offer to select again: the new results' one with the selected offer's id and product. */
const getKeptOfferId = (activePage: CatalogPage | undefined, offers: IPurchasableOffer[]) => {
    if (!activePage || (activePage.mode !== CatalogPage.MODE_SEARCH)) return -1;

    const selected = activePage.offers.find(offer => (offer.offerId === activePage.selectedOfferId));
    const product = selected ? getOfferProduct(selected) : undefined;

    if (!selected || !product) return -1;

    const kept = offers.find((offer) => {
        const offerProduct = getOfferProduct(offer);

        return (offer.offerId === selected.offerId) && (offerProduct?.productType === product.productType) && (offerProduct.classId === product.classId);
    });

    return kept?.offerId ?? -1;
};

export const useCatalogSearch = () => {
    const searchValue = useCatalogStore(x => x.searchText);
    const floorItems = useSystemStore(x => x.floorItems);
    const wallItems = useSystemStore(x => x.wallItems);
    const productData = useSystemStore(x => x.productData);
    const catalogType = useCatalogType();
    const rootNode = useCatalogRootNode();
    const offersToNodes = useCatalogStore(x => x.offersToNodes);
    const { setSearchResult, setSearchParameters, setSearchText: setSearchValue, setSearchedFurniture } = useCatalogActions();
    // Text restored as the catalogue shows has its results already up, so the first run waits for a
    // change.
    const restoredSearch = useRef(searchValue.length > 0);
    const store = useCatalogStoreApi();
    const { processAsOffer } = useCatalogOfferActions();

    const getVisibleOfferNodes = (offerId: number) => (offersToNodes[offerId] ?? []).filter(node => node.visible);

    /**
     * The builders club catalogue finds a furni by its builders club offer only, the normal one by
     * its purchase offer, else its rent offer, each only while a visible page has it.
     */
    const getSearchResultOffer = (furnitureData: IFurnitureData): { offerId: number; isRent: boolean } | undefined => {
        if (catalogType === CatalogTypeEnum.BuildersClub) return ((furnitureData.bcOfferId !== -1) && getVisibleOfferNodes(furnitureData.bcOfferId).length) ? { offerId: furnitureData.bcOfferId, isRent: false } : undefined;

        if ((furnitureData.purchaseOfferId !== -1) && getVisibleOfferNodes(furnitureData.purchaseOfferId).length) return { offerId: furnitureData.purchaseOfferId, isRent: false };

        if ((furnitureData.rentOfferId !== -1) && getVisibleOfferNodes(furnitureData.rentOfferId).length) return { offerId: furnitureData.rentOfferId, isRent: true };

        return undefined;
    };

    const performSearch = (searchText: string, keepSelection: boolean) => {
        if (!rootNode) return;

        const search = searchText.toLocaleLowerCase();
        const turkishSearch = searchLowerCase(searchText, 'tr');
        const furnitureDatas: Record<number, IFurnitureData> = { ...floorItems, ...wallItems };
        const purchasableOffers: IPurchasableOffer[] = [];
        const foundFurniLines: string[] = [];
        const matchedPageIds = new Set<number>();

        for (const furnitureData of Object.values(furnitureDatas)) {
            if (!furnitureData) continue;

            if ((catalogType === CatalogTypeEnum.BuildersClub) && !furnitureData.availableForBuildersClub) continue;

            if ((catalogType === CatalogTypeEnum.Normal) && furnitureData.excludeDynamic) continue;

            const { terms, turkishName } = getSearchEntry(furnitureData, productData[furnitureData.className]?.name ?? '');

            if (!turkishName.includes(turkishSearch) && !terms.some(term => term.indexOf(search) >= 0)) continue;

            const found = getSearchResultOffer(furnitureData);

            if (found) {
                // The offer's pages match, whatever the furni's class.
                for (const node of getVisibleOfferNodes(found.offerId)) matchedPageIds.add(node.pageId);

                // The builders club's own `bc_` furni are not offered as results.
                if (furnitureData.className.startsWith('bc_')) continue;

                const offer = processAsOffer(furnitureData, found.offerId, found.isRent);

                if (offer) purchasableOffers.push(offer);

                if (purchasableOffers.length >= MAX_SEARCH_RESULTS) break;
            } else if ((catalogType === CatalogTypeEnum.BuildersClub) && (furnitureData.furniLine !== '')) {
                const furniLine = furnitureData.furniLine.toLocaleLowerCase();

                if (foundFurniLines.indexOf(furniLine) < 0) foundFurniLines.push(furniLine);
            }
        }

        const marked = new Set<ICatalogNode>();
        const nodes: ICatalogSearchNode[] = [];

        markSearchNodes(search, foundFurniLines, matchedPageIds, rootNode, marked, true);
        addSearchNodesToList(rootNode, marked, 1, nodes);

        setSearchParameters({ count: purchasableOffers.length.toString(), needle: searchText });
        setSearchResult({
            searchValue: search,
            offers: purchasableOffers,
            nodes,
            deactivatedNodes: store.getState().activeNodes,
        });
        setSearchedFurniture({ floorItems, wallItems });

        const keptOfferId = keepSelection ? getKeptOfferId(store.getState().activePage, purchasableOffers) : -1;

        showCatalogPage(store, -1, 'default_3x3', SEARCH_PAGE_LOCALIZATION, purchasableOffers, keptOfferId, false, CatalogPage.MODE_SEARCH);
    };

    useEffect(() => {
        if (restoredSearch.current) {
            restoredSearch.current = false;

            return;
        }

        if (!searchValue.length) {
            setSearchResult(undefined);

            return;
        }

        const timeout = setTimeout(() => performSearch(searchValue, false), 300);

        return () => clearTimeout(timeout);
    }, [ offersToNodes, catalogType, rootNode, searchValue ]);

    // A search page made with other furniture names is searched again with these.
    useEffect(() => {
        const { activePage, searchedFurniture } = store.getState();

        if (!searchValue.length || (activePage?.mode !== CatalogPage.MODE_SEARCH)) return;

        if ((searchedFurniture?.floorItems === floorItems) && (searchedFurniture.wallItems === wallItems)) return;

        performSearch(searchValue, true);
    }, [ floorItems, wallItems ]);

    return { searchValue, setSearchValue };
};
