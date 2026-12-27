/**
 * The snowwar game token purchase, over the offers `gameTokensStore` keeps. The games window starts
 * it. The catalogue's dialog lives in its window-scoped store, so the offer is left in
 * `gameTokensStore` and the catalogue opens the confirmation
 * (`bridgeGameTokensPurchaseConfirmation`).
 */
import { GetSnowWarGameTokensOfferComposer, PurchaseSnowWarGameTokensOfferComposer } from '@nitrodevco/nitro-packets';

import { Send } from '#base/context/communication';
import { gameTokensStore } from '#base/context/game-tokens';

/** A known offer goes to the purchase confirmation; an unknown one asks the server for the offers instead. */
export const buySnowWarTokensOffer = (send: Send, localizationId: string) => {
    const { offers, setConfirmationRequest } = gameTokensStore.getState();
    const offer = offers[localizationId];

    if (offer) {
        setConfirmationRequest(offer);

        return;
    }

    send(new GetSnowWarGameTokensOfferComposer({}));
};

/** An unknown id sends nothing. */
export const purchaseGameTokensOffer = (send: Send, localizationId: string) => {
    const offer = gameTokensStore.getState().offers[localizationId];

    if (!offer) return;

    send(new PurchaseSnowWarGameTokensOfferComposer({ offerId: offer.offerId }));
};
