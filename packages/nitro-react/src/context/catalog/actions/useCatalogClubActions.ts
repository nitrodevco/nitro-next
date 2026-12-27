import { useCatalogStoreApi } from '../useCatalogStoreApi';

export const useCatalogClubActions = () => {
    const state = useCatalogStoreApi().getState();

    return {
        setClubOffers: state.setClubOffers,
        setClubBuyConfirmation: state.setClubBuyConfirmation,
        setClubExtendOffer: state.setClubExtendOffer,
        setClubGiftInfo: state.setClubGiftInfo,
        consumeClubGift: state.consumeClubGift,
        setClubGiftConfirmation: state.setClubGiftConfirmation,
        setVipBenefitsVisible: state.setVipBenefitsVisible,
        setVipPurchasePageName: state.setVipPurchasePageName,
        setClubKickbackData: state.setClubKickbackData,
        setClubCenterGiftsAvailable: state.setClubCenterGiftsAvailable,
        setClubBadgeId: state.setClubBadgeId,
        setClubCenterUpdating: state.setClubCenterUpdating,
    };
};
