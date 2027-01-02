/**
 * The catalogue's index and where the user is in it (`CatalogNavigator`): the node tree, the open
 * path and folders, the page a link asked for before the index arrived, and the search that replaces
 * the navigation list while it is on.
 */
import { CatalogRequestedPageUtilities, ICatalogNode, ICatalogRequestedPage, ICatalogSearchResult, IFurnitureData } from '@nitrodevco/nitro-api';
import { StateCreator } from 'zustand';

type State = {
    rootNode: ICatalogNode | undefined;
    /** Every node that lists an offer, by offer id. */
    offersToNodes: Record<number, ICatalogNode[]>;
    /** The path from the tab down to the page being shown; a node is active when it is on it. */
    activeNodes: ICatalogNode[];
    /** The unfolded folders. Nodes, not page ids, as every folder that only groups pages has page id -1. */
    openNodes: ICatalogNode[];
    requestedPage: ICatalogRequestedPage;
    searchResult: ICatalogSearchResult | undefined;
    /**
     * The last search's offer count and text, which outlast the search; the search page's header
     * text (`${catalog.search.results}`) reads them.
     */
    searchParameters: { count: string; needle: string } | undefined;
    /** The window is hidden, not taken down, so the text lasts until cleared. */
    searchText: string;
    /**
     * The furni data the shown search was made from. If names change while the catalogue is hidden,
     * it is searched again when the catalogue shows.
     */
    searchedFurniture: { floorItems: Record<number, IFurnitureData>; wallItems: Record<number, IFurnitureData> } | undefined;
    /**
     * `CatalogIndexMessage.newAdditionsAvailable`, cleared when the index opens on them or else the
     * next time the window opens, which is also when `MarkCatalogNewAdditionsPageOpened` is sent.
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
