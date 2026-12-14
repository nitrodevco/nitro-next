/**
 * The catalogue's index and where the user is in it - Flash's `CatalogNavigator` (the node tree
 * `CatalogIndexMessage` builds, the offer -> nodes map, the open path and the unfolded folders),
 * the page a link asked for before the index arrived (`RequestedPage`), and the search that
 * replaces the navigation list while it is on (`HabboCatalog.performSearch`): its text, which
 * Flash's window keeps while it is hidden, its result, the parameters its header text reads, and
 * the furni names it was made with.
 */
import { CatalogRequestedPageUtilities, ICatalogNode, ICatalogRequestedPage, ICatalogSearchResult, IFurnitureData } from '@nitrodevco/nitro-api';
import { StateCreator } from 'zustand';

type State = {
    rootNode: ICatalogNode | undefined;
    /** Every node that lists an offer, by offer id - `CatalogNavigator.getNodesByOfferId`. */
    offersToNodes: Record<number, ICatalogNode[]>;
    /** The path from the tab down to the page being shown; a node is active when it is on it. */
    activeNodes: ICatalogNode[];
    /**
     * The folders that are unfolded in the navigation. Nodes, not page ids: a category that only
     * groups pages has page id -1, so every such folder would share one id.
     */
    openNodes: ICatalogNode[];
    requestedPage: ICatalogRequestedPage;
    searchResult: ICatalogSearchResult | undefined;
    /**
     * `performSearch`'s `registerParameter("catalog.search.results", "count" | "needle", ...)`: the
     * last search's offer count and text. Flash keeps them on the `Localization`, so they outlast the
     * search; the search page's header text (`${catalog.search.results}`) reads them.
     */
    searchParameters: { count: string; needle: string } | undefined;
    /** `search.input`'s text: the window is hidden, not taken down, so it lasts until cleared. */
    searchText: string;
    /**
     * The furni data tables the shown search was made from. Names changing while the catalogue is
     * hidden leave it behind (`CatalogWindowState.ensureSearchEntries`), and it is searched again
     * when the catalogue shows.
     */
    searchedFurniture: { floorItems: Record<number, IFurnitureData>; wallItems: Record<number, IFurnitureData> } | undefined;
    /**
     * `§_-31q§`: `CatalogIndexMessage.newAdditionsAvailable`, cleared the first time the window
     * opens after it, which is when `toggleCatalog` sends `MarkCatalogNewAdditionsPageOpened`.
     */
    newAdditionsAvailable: boolean;
};

type Actions = {
    setRootNode: (rootNode: ICatalogNode | undefined) => void;
    setOffersToNodes: (offersToNodes: Record<number, ICatalogNode[]>) => void;
    setActiveNodes: (activeNodes: ICatalogNode[]) => void;
    setOpenNodes: (openNodes: ICatalogNode[]) => void;
    setRequestedPage: (requestedPage: ICatalogRequestedPage) => void;
    setSearchResult: (searchResult: ICatalogSearchResult | undefined) => void;
    setSearchParameters: (searchParameters: State['searchParameters']) => void;
    setSearchText: (searchText: string) => void;
    setSearchedFurniture: (searchedFurniture: State['searchedFurniture']) => void;
    setNewAdditionsAvailable: (newAdditionsAvailable: boolean) => void;
};

export const CatalogIndexSliceInitialState: State = {
    rootNode: undefined,
    offersToNodes: {},
    activeNodes: [],
    openNodes: [],
    requestedPage: CatalogRequestedPageUtilities.getEmpty(),
    searchResult: undefined,
    searchParameters: undefined,
    searchText: '',
    searchedFurniture: undefined,
    newAdditionsAvailable: false,
};

export type CatalogIndexSlice = State & Actions;

export const createCatalogIndexSlice: StateCreator<CatalogIndexSlice, [], [], CatalogIndexSlice> = set => ({
    ...CatalogIndexSliceInitialState,
    setRootNode: rootNode => set({ rootNode }),
    setOffersToNodes: offersToNodes => set({ offersToNodes }),
    setActiveNodes: activeNodes => set({ activeNodes }),
    setOpenNodes: openNodes => set({ openNodes }),
    setRequestedPage: requestedPage => set({ requestedPage }),
    setSearchResult: searchResult => set({ searchResult }),
    setSearchParameters: searchParameters => set({ searchParameters }),
    setSearchText: searchText => set({ searchText }),
    setSearchedFurniture: searchedFurniture => set({ searchedFurniture }),
    setNewAdditionsAvailable: newAdditionsAvailable => set({ newAdditionsAvailable }),
});
