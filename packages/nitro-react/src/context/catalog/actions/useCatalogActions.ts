import { useCatalogStoreApi } from '../useCatalogStoreApi';

/**
 * Every slice's actions. Actions never change, so they are read off the store: subscribing would
 * re-render for nothing.
 */
export const useCatalogActions = () => {
    const state = useCatalogStoreApi().getState();

    return {
        setRootNode: state.setRootNode,
        setOffersToNodes: state.setOffersToNodes,
        setActiveNodes: state.setActiveNodes,
        setOpenNodes: state.setOpenNodes,
        setRequestedPage: state.setRequestedPage,
        setSearchResult: state.setSearchResult,
        setSearchParameters: state.setSearchParameters,
        setSearchText: state.setSearchText,
        setSearchedFurniture: state.setSearchedFurniture,
        setIsBusy: state.setIsBusy,
        setActivePageId: state.setActivePageId,
        setActivePage: state.setActivePage,
        setForceRefresh: state.setForceRefresh,
        setFrontPageItems: state.setFrontPageItems,
        setActivePurchase: state.setActivePurchase,
        setIsPurchasing: state.setIsPurchasing,
        resetCatalog: state.resetCatalog,
    };
};
