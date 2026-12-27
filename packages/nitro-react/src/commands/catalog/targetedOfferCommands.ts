/**
 * What the targeted offer and Habbo Mall offer views do (`OfferController`). Each sends its packet
 * and writes `targetedOfferStore`.
 */
import { EventLogComposer, PurchaseTargetedOfferComposer, SetTargetedOfferStateComposer, ShopTargetedOfferViewedComposer } from '@nitrodevco/nitro-packets';

import { Send } from '#base/context/communication';
import { configString } from '#base/context/system';
import {
    HabboMallOffer,
    isTargetedOfferExpired,
    purchasedTargetedOffer,
    TARGETED_OFFER_DIALOG_LAYOUT,
    TARGETED_OFFER_DIALOG_VARIATION_LAYOUT,
    TARGETED_OFFER_STATE_MAXIMIZED,
    TARGETED_OFFER_STATE_MINIMIZED,
    TARGETED_OFFER_STATE_PREVIEWED,
    TARGETED_OFFER_STATE_REJECTED,
    TARGETED_OFFER_STATE_SELECTED,
    TargetedOffer,
    targetedOfferStore,
} from '#base/context/targeted-offers';

import { openCreditsHabblet } from './catalogClubCommands';

export const TARGETED_OFFER_OPEN_CREDITS_PAGE_CLICKED = 'targeted.offer.open.credits.page.clicked';

export const destroyTargetedOfferView = () => {
    const { hideView, setOffer, setMallOffer } = targetedOfferStore.getState();

    hideView();
    setOffer(null);
    setMallOffer(null);
};

/** Docks the offer in the toolbar's extension column. */
export const minimizeTargetedOffer = (send: Send, offer: TargetedOffer) => {
    const { showMinimizedView, setOffer } = targetedOfferStore.getState();

    destroyTargetedOfferView();
    setOffer(offer);
    showMinimizedView();

    send(new SetTargetedOfferStateComposer({ targetedOfferId: offer.id, trackingState: TARGETED_OFFER_STATE_MINIMIZED }));
};

/**
 * Nothing while the dialog is up. Otherwise the view that is up goes and, unless the offer has run
 * out, the dialog is built: with the layout `targeted.offer.override.layout.<id>` names when the
 * catalogue has that asset, else the default.
 */
export const maximizeTargetedOffer = (send: Send, offer: TargetedOffer) => {
    const { view, showDialogView, setOffer } = targetedOfferStore.getState();

    if (view === 'dialog') return;

    destroyTargetedOfferView();

    if (isTargetedOfferExpired(offer, performance.now())) return;

    const override = configString(`targeted.offer.override.layout.${offer.id}`);

    setOffer(offer);
    showDialogView((override === TARGETED_OFFER_DIALOG_VARIATION_LAYOUT) ? TARGETED_OFFER_DIALOG_VARIATION_LAYOUT : TARGETED_OFFER_DIALOG_LAYOUT);

    send(new SetTargetedOfferStateComposer({ targetedOfferId: offer.id, trackingState: TARGETED_OFFER_STATE_MAXIMIZED }));
};

/** Nothing while the confirmation is already up. */
export const showTargetedOfferConfirmation = (offer: TargetedOffer, quantity: number) => {
    const { view, showConfirmationView, setOffer } = targetedOfferStore.getState();

    if (view === 'confirmation') return;

    destroyTargetedOfferView();
    setOffer(offer);
    showConfirmationView(quantity);
};

/** Counted off the limit, and minimized while any are left. */
export const purchaseTargetedOffer = (send: Send, offer: TargetedOffer, quantity: number) => {
    send(new PurchaseTargetedOfferComposer({ offerId: offer.id, quantity }));

    const purchased = purchasedTargetedOffer(offer, quantity);

    if (purchased.purchaseLimit > 0) minimizeTargetedOffer(send, purchased);
    else destroyTargetedOfferView();
};

export const sendTargetedOfferLogEvent = (send: Send, action: string, extra: string = '') =>
    send(new EventLogComposer({ event: 'TargetedOffers', data: 'FLASH.UNKNOWN', action, extraString: extra, extraInt: 0 }));

export const purchaseTargetedOfferCredits = (send: Send, offer: TargetedOffer) => {
    sendTargetedOfferLogEvent(send, TARGETED_OFFER_OPEN_CREDITS_PAGE_CLICKED, offer.identifier);
    openCreditsHabblet();
};

/** A rejected offer is dropped; a new (0), selected or previewed one opens its dialog, any other docks. */
export const onHabboMallOffer = (send: Send, offer: HabboMallOffer) => {
    switch (offer.trackingState) {
        case TARGETED_OFFER_STATE_REJECTED:
            return;
        case 0:
        case TARGETED_OFFER_STATE_SELECTED:
        case TARGETED_OFFER_STATE_PREVIEWED:
            maximizeMallOffer(send, offer);
            return;
        default:
            minimizeMallOffer(offer);
    }
};

/** Nothing while the mall dialog is up; the server is told it was previewed. */
export const maximizeMallOffer = (send: Send, offer: HabboMallOffer) => {
    const { view, showMallDialogView, setMallOffer } = targetedOfferStore.getState();

    if (view === 'mallDialog') return;

    destroyTargetedOfferView();
    setMallOffer(offer);
    showMallDialogView();

    send(new ShopTargetedOfferViewedComposer({ targetedOfferId: offer.targetedOfferId, trackingState: TARGETED_OFFER_STATE_PREVIEWED }));
};

/** Nothing is sent. */
export const minimizeMallOffer = (offer: HabboMallOffer) => {
    const { showMallMinimizedView, setMallOffer } = targetedOfferStore.getState();

    destroyTargetedOfferView();
    setMallOffer(offer);
    showMallMinimizedView();
};

/** The dialog's buy button: tells the server it was opened (1), opens the web shop and docks. */
export const openHabboMallOffer = (send: Send, offer: HabboMallOffer) => {
    send(new ShopTargetedOfferViewedComposer({ targetedOfferId: offer.targetedOfferId, trackingState: TARGETED_OFFER_STATE_MAXIMIZED }));
    openCreditsHabblet();
    minimizeMallOffer(offer);
};

/** The close button: tells the server it was closed (4) and docks. */
export const closeHabboMallOffer = (send: Send, offer: HabboMallOffer) => {
    send(new ShopTargetedOfferViewedComposer({ targetedOfferId: offer.targetedOfferId, trackingState: TARGETED_OFFER_STATE_MINIMIZED }));
    minimizeMallOffer(offer);
};
