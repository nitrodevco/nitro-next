import { useCatalogStoreApi } from '../useCatalogStoreApi';

export const useCatalogRoomAdActions = () => {
    const state = useCatalogStoreApi().getState();

    return {
        setRoomAdPurchaseData: state.setRoomAdPurchaseData,
        updateRoomAdPurchaseData: state.updateRoomAdPurchaseData,
        clearRoomAdPurchaseData: state.clearRoomAdPurchaseData,
        setRoomAdPurchaseInfo: state.setRoomAdPurchaseInfo,
    };
};
