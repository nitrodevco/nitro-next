/** Actions never change, so this is read off the store once: subscribing would re-render for nothing. */
import { catalogPurchaseStore } from '../store/CatalogPurchaseStore';

const state = catalogPurchaseStore.getState();

const actions = {
    setGiftReceiver: state.setGiftReceiver,
};

export const useCatalogGiftReceiverActions = () => actions;
