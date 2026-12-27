import { useCatalogStoreApi } from '../useCatalogStoreApi';

/**
 * The purchase store actions a view may call itself. Everything that talks to the server or opens a
 * dialog goes through `commands/catalog/catalogPurchaseFlowCommands`.
 */
export const useCatalogPurchaseActions = () => {
    const state = useCatalogStoreApi().getState();

    return {
        setPurchaseWidgetState: state.setPurchaseWidgetState,
        setPurchaseIconNode: state.setPurchaseIconNode,
    };
};
