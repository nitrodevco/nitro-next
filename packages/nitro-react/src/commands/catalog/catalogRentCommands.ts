/**
 * Renting a rentable furni again or buying it out (`RentConfirmationWindow`). The window's state is
 * in the app-wide `catalogPurchaseStore`, because the infostand and the inventory open it.
 */
import { FurnitureTypeEnum, IFurnitureData } from '@nitrodevco/nitro-api';
import { ExtendRentOrBuyoutFurniComposer, ExtendRentOrBuyoutStripItemComposer, GetRentOrBuyoutOfferComposer } from '@nitrodevco/nitro-packets';

import { catalogPurchaseStore, RENT_CONFIRMATION_MODE_INFOSTAND, RENT_CONFIRMATION_MODE_INVENTORY } from '#base/context/catalog-purchase';
import { Send } from '#base/context/communication';
import { userStore } from '#base/context/user';

import { showNotEnoughActivityPointsAlert, showNotEnoughCreditsAlert } from './catalogClubCommands';

/**
 * The infostand passes a room object id, the inventory a strip id; which one is given sets the mode.
 * An open window closes and the server is asked for the cost.
 */
export const openRentConfirmationWindow = (send: Send, furniData: IFurnitureData, isBuyout: boolean, objectId: number = -1, stripId: number = -1) => {
    catalogPurchaseStore.getState().setRentRequest({
        furniData,
        isBuyout,
        objectId,
        stripId,
        mode: (objectId > -1) ? RENT_CONFIRMATION_MODE_INFOSTAND : RENT_CONFIRMATION_MODE_INVENTORY,
    });

    send(new GetRentOrBuyoutOfferComposer({ isWallItem: (furniData.type === FurnitureTypeEnum.Wall), furniTypeName: furniData.fullName, isBuyout }));
};

/**
 * An answer for the furni type asked about builds the window, unless the purse cannot pay (the "not
 * enough" alerts instead).
 */
export const onFurniRentOrBuyoutOffer = (offer: { furniTypeName: string; buyout: boolean; priceInCredits: number; priceInActivityPoints: number; activityPointType: number }) => {
    const { rentRequest, setRentOffer } = catalogPurchaseStore.getState();

    if (!rentRequest || (rentRequest.furniData.fullName !== offer.furniTypeName)) return;

    const { credits, activityPoints } = userStore.getState();

    if (credits < offer.priceInCredits) {
        showNotEnoughCreditsAlert();

        return;
    }

    if ((activityPoints[offer.activityPointType] ?? 0) < offer.priceInActivityPoints) {
        showNotEnoughActivityPointsAlert(offer.activityPointType);

        return;
    }

    setRentOffer({ isBuyout: offer.buyout, priceInCredits: offer.priceInCredits, priceInActivityPoints: offer.priceInActivityPoints, activityPointType: offer.activityPointType });
};

/** The furni type it was for is kept, as in Flash. */
export const closeRentConfirmation = () => catalogPurchaseStore.getState().setRentOffer(undefined);

/** Extends or buys out the furni in the room or in the inventory, then closes. */
export const confirmRentConfirmation = (send: Send) => {
    const { rentRequest, rentOffer } = catalogPurchaseStore.getState();

    if (!rentRequest || !rentOffer) return;

    switch (rentRequest.mode) {
        case RENT_CONFIRMATION_MODE_INFOSTAND:
            send(new ExtendRentOrBuyoutFurniComposer({ isWallItem: (rentRequest.furniData.type === FurnitureTypeEnum.Wall), objectId: rentRequest.objectId, isBuyout: rentOffer.isBuyout }));
            break;
        case RENT_CONFIRMATION_MODE_INVENTORY:
            send(new ExtendRentOrBuyoutStripItemComposer({ itemId: rentRequest.stripId, isBuyout: rentOffer.isBuyout }));
            break;
    }

    closeRentConfirmation();
};
