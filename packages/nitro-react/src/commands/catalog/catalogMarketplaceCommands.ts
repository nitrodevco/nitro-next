/**
 * The catalogue's marketplace calls (`MarketPlaceLogic`) and the private offer list. Each takes the
 * window's catalogue store, which holds the state (`CatalogMarketplaceSlice`).
 *
 * Redeeming sold offers is left out: nothing in the client calls it, and the server pays out a sold
 * offer's credits.
 *
 * `send` does not say whether it succeeded, so a request counts as sent: the `send_failed` alert
 * never shows, and a list that does not come fails at its timeout.
 */
import { BuyMarketplaceOfferComposer, BuyPrivateMarketplaceOfferComposer, CancelAllMarketplaceOffersComposer, CancelMarketplaceOfferComposer, CancelPrivateMarketplaceOfferComposer, ClearMarketplaceOwnHistoryComposer, GetMarketplaceItemStatsComposer, GetMarketplaceOffersComposer, GetMarketplaceOwnOffersComposer, GetPrivateMarketplaceOffersReceivedComposer, GetPrivateMarketplaceOffersSentComposer, IPrivateMarketplaceOffer, RecallAllPrivateMarketplaceOffersComposer } from '@nitrodevco/nitro-packets';
import { StoreApi } from 'zustand';

import { CatalogStore, PrivateMarketplacePending, PrivateMarketplacePendingKey } from '#base/context/catalog';
import { Send } from '#base/context/communication';
import { systemStore } from '#base/context/system';
import { userStore } from '#base/context/user';
import { isMarketplaceOwnCategoryClearable, isMarketplacePosterItem, MARKETPLACE_OFFER_SOURCE_ALL, MARKETPLACE_OFFER_STATUS_ONGOING, MARKETPLACE_OWN_CATEGORY_OPEN, MARKETPLACE_PURCHASE_CONFIRM_TYPE_NORMAL, MarketplaceOfferData, PrivateMarketplaceDirection, resolveMarketplaceStatsCategory } from '#base/utils';

type CatalogStoreApi = StoreApi<CatalogStore>;

/**
 * The search is kept for `refreshOffers`, then sent with the offer source (every offer unless
 * named). Returns the offer list's serial at that moment, so a view can wait for a newer list.
 */
export const requestMarketplaceOffers = (send: Send, store: CatalogStoreApi, minPrice: number, maxPrice: number, searchString: string, sortType: number, combineUniques: boolean = true, offerSource: number = MARKETPLACE_OFFER_SOURCE_ALL) => {
    const { marketplaceOffersSerial, setMarketplaceSearch } = store.getState();

    setMarketplaceSearch({ minPrice, maxPrice, searchString, sortType, combineUniques, offerSource });

    send(new GetMarketplaceOffersComposer({ minPrice, maxPrice, searchString, sortType, combineUniques, offerSource }));

    return marketplaceOffersSerial;
};

/** The last search again, its offer source too. */
export const refreshMarketplaceOffers = (send: Send, store: CatalogStoreApi) => {
    const { minPrice, maxPrice, searchString, sortType, combineUniques, offerSource } = store.getState().marketplaceSearch;

    requestMarketplaceOffers(send, store, minPrice, maxPrice, searchString, sortType, combineUniques, offerSource);
};

/** Returns the own list's serial at that moment, so a view can wait for a newer list. */
export const requestMarketplaceOwnItems = (send: Send, store: CatalogStoreApi, category: number = MARKETPLACE_OWN_CATEGORY_OPEN) => {
    const { marketplaceOwnOffersSerial, setMarketplaceOwnOffersCategory } = store.getState();

    setMarketplaceOwnOffersCategory(category);

    send(new GetMarketplaceOwnOffersComposer({ category }));

    return marketplaceOwnOffersSerial;
};

/** Keeps which furni the answer is for; a poster sends its poster id. */
export const requestMarketplaceItemStats = (send: Send, store: CatalogStoreApi, offer: MarketplaceOfferData) => {
    const category = resolveMarketplaceStatsCategory(offer);
    const extraData = isMarketplacePosterItem(offer, systemStore.getState().wallItems) ? offer.extraData : undefined;

    store.getState().setMarketplaceStatsRequest(category, offer.furniId);

    send(new GetMarketplaceItemStatsComposer({ category, furniTypeId: offer.furniId, extraData }));
};

/**
 * Flash asks whether to open the web shop. This client has no shop to open, so it is an alert with
 * the same texts.
 */
export const showMarketplaceNotEnoughCreditsAlert = () => {
    const { getLocalizationValue, showAlert } = systemStore.getState();

    showAlert(getLocalizationValue('catalog.alert.notenough.title'), getLocalizationValue('catalog.alert.notenough.credits.description'));
};

/** A held offer the purse can pay for opens the purchase confirmation. */
export const buyMarketplaceOffer = (store: CatalogStoreApi, offerId: number) => {
    const { marketplaceOffers, setMarketplaceConfirmation } = store.getState();

    if (!marketplaceOffers) return;

    const offer = marketplaceOffers.find(held => held.offerId === offerId);

    if (!offer) return;

    if (userStore.getState().credits < offer.price) {
        showMarketplaceNotEnoughCreditsAlert();

        return;
    }

    setMarketplaceConfirmation({ type: MARKETPLACE_PURCHASE_CONFIRM_TYPE_NORMAL, offer });
};

/** The purchase confirmation's buy button. */
export const confirmMarketplacePurchase = (send: Send, offerId: number) => send(new BuyMarketplaceOfferComposer({ offerId }));

/** Takes back an own offer. */
export const redeemExpiredMarketplaceOffer = (send: Send, offerId: number) => send(new CancelMarketplaceOfferComposer({ offerId }));

export const recallAllMarketplaceOffers = (send: Send) => send(new CancelAllMarketplaceOffersComposer({}));

/** Only a sold or expired category; the answer clears the list if it is still that one. */
export const clearMarketplaceOwnHistory = (send: Send, store: CatalogStoreApi, category: number) => {
    if (!isMarketplaceOwnCategoryClearable(category)) return;

    store.getState().setMarketplacePendingClearCategory(category);

    send(new ClearMarketplaceOwnHistoryComposer({ category }));
};

/** How long the private list, and each of its requests, is waited for. */
const PRIVATE_MARKETPLACE_TIMEOUT_MS = 15000;

/** Bought, and the result the not-enough-credits alert answers; anything else was not bought. */
const PRIVATE_BUY_RESULT_OK = 1;
const PRIVATE_BUY_RESULT_NOT_ENOUGH_CREDITS = 4;

/**
 * Per catalogue store: the list's load timer, one per pending request, and how many times the window
 * was opened (`windows`), so that a recall confirmed from a window closed since does nothing, as in
 * Flash.
 */
interface PrivateMarketplaceTimers {
    load: ReturnType<typeof setTimeout> | undefined;
    pending: Map<PrivateMarketplacePendingKey, ReturnType<typeof setTimeout>>;
    windows: number;
}

const privateMarketplaceTimers = new WeakMap<CatalogStoreApi, PrivateMarketplaceTimers>();

const getPrivateMarketplaceTimers = (store: CatalogStoreApi) => {
    let timers = privateMarketplaceTimers.get(store);

    if (!timers) {
        timers = { load: undefined, pending: new Map(), windows: 0 };
        privateMarketplaceTimers.set(store, timers);
    }

    return timers;
};

const clearPrivateMarketplaceLoad = (store: CatalogStoreApi) => {
    const timers = getPrivateMarketplaceTimers(store);

    clearTimeout(timers.load);
    timers.load = undefined;
};

/** The key is an offer's id, or `'all'`. */
export const isPrivateMarketplaceRequestPending = (pending: readonly PrivateMarketplacePending[], key: PrivateMarketplacePendingKey) => pending.some(entry => entry.key === key);

/**
 * Whether `recall_all_button` is enabled: in the sent list, with an open offer and no request of
 * that list waiting for its answer.
 */
export const canRecallAllPrivateMarketplaceOffers = (direction: PrivateMarketplaceDirection, offers: readonly IPrivateMarketplaceOffer[] | undefined, pending: readonly PrivateMarketplacePending[]) => (direction === 'sent')
    && !!offers?.some(offer => offer.status === MARKETPLACE_OFFER_STATUS_ONGOING)
    && !pending.some(entry => entry.direction === 'sent');

/** The fallback is used when the hotel has no text or answers the key itself. */
const privateMarketplaceText = (key: string, fallback: string) => {
    const text = systemStore.getState().getLocalizationValue(key, fallback);

    return (text && (text !== key)) ? text : fallback;
};

/** Titled `catalog.marketplace.operation_failed.topic`. */
const showPrivateMarketplaceAlert = (key: string, fallback: string) => systemStore.getState().showAlert(privateMarketplaceText('catalog.marketplace.operation_failed.topic', 'Marketplace'), privateMarketplaceText(key, fallback));

/**
 * Drops the list shown ("Loading…") and waits for the new one; on timeout the page says it could not
 * load it.
 */
export const requestPrivateMarketplaceOffers = (send: Send, store: CatalogStoreApi, direction: PrivateMarketplaceDirection) => {
    const timers = getPrivateMarketplaceTimers(store);

    clearPrivateMarketplaceLoad(store);

    send((direction === 'received') ? new GetPrivateMarketplaceOffersReceivedComposer({}) : new GetPrivateMarketplaceOffersSentComposer({}));

    timers.load = setTimeout(() => {
        timers.load = undefined;
        store.getState().setMarketplacePrivateList({ marketplacePrivateLoadFailed: true });
    }, PRIVATE_MARKETPLACE_TIMEOUT_MS);

    store.getState().setMarketplacePrivateList({ marketplacePrivateDirection: direction, marketplacePrivateOffers: undefined, marketplacePrivateLoadFailed: false });
};

/** Marks the list's window as up and asks for its list. */
export const openPrivateMarketplaceOffers = (send: Send, store: CatalogStoreApi, direction: PrivateMarketplaceDirection) => {
    getPrivateMarketplaceTimers(store).windows++;

    store.getState().setMarketplacePrivateList({ marketplacePrivateOpen: true });

    requestPrivateMarketplaceOffers(send, store, direction);
};

/**
 * Drops the window, its list, the search and the price order, and stops waiting for the list. A
 * request that is out stays pending until it is answered or times out.
 */
export const closePrivateMarketplaceOffers = (store: CatalogStoreApi) => {
    clearPrivateMarketplaceLoad(store);

    store.getState().setMarketplacePrivateList({ marketplacePrivateOpen: false, marketplacePrivateOffers: undefined, marketplacePrivateQuery: '', marketplacePrivateSort: 0 });
};

/** The text trimmed and in lower case; the list renders again filtered by it. */
export const searchPrivateMarketplaceOffers = (store: CatalogStoreApi, text: string) => store.getState().setMarketplacePrivateList({ marketplacePrivateQuery: text.trim().toLowerCase() });

export const sortPrivateMarketplaceOffers = (store: CatalogStoreApi, selection: number) => store.getState().setMarketplacePrivateList({ marketplacePrivateSort: selection });

/** A list is shown only while the window is up and asks for that direction. */
export const onPrivateMarketplaceOffers = (store: CatalogStoreApi, direction: PrivateMarketplaceDirection, offers: readonly IPrivateMarketplaceOffer[]) => {
    const { marketplacePrivateOpen, marketplacePrivateDirection, setMarketplacePrivateList } = store.getState();

    if (!marketplacePrivateOpen || (marketplacePrivateDirection !== direction)) return;

    clearPrivateMarketplaceLoad(store);

    setMarketplacePrivateList({ marketplacePrivateOffers: offers, marketplacePrivateLoadFailed: false });
};

const releasePrivateMarketplaceRequest = (store: CatalogStoreApi, key: PrivateMarketplacePendingKey) => {
    const timers = getPrivateMarketplaceTimers(store);
    const { marketplacePrivatePending, setMarketplacePrivatePending } = store.getState();

    clearTimeout(timers.pending.get(key));
    timers.pending.delete(key);

    if (isPrivateMarketplaceRequestPending(marketplacePrivatePending, key)) setMarketplacePrivatePending(marketplacePrivatePending.filter(entry => entry.key !== key));
};

/**
 * Sends a request and waits for it; after the timeout it is let go and, while the window still shows
 * its direction, that list is asked for again. Its button is disabled while it waits; a take back
 * disables `recall_all_button` too.
 */
const sendPrivateMarketplaceRequest = (send: Send, store: CatalogStoreApi, direction: PrivateMarketplaceDirection, key: PrivateMarketplacePendingKey, packet: BuyPrivateMarketplaceOfferComposer | CancelPrivateMarketplaceOfferComposer | RecallAllPrivateMarketplaceOffersComposer) => {
    const timers = getPrivateMarketplaceTimers(store);

    send(packet);

    timers.pending.set(key, setTimeout(() => {
        releasePrivateMarketplaceRequest(store, key);

        const { marketplacePrivateOpen, marketplacePrivateDirection } = store.getState();

        if (marketplacePrivateOpen && (marketplacePrivateDirection === direction)) requestPrivateMarketplaceOffers(send, store, direction);
    }, PRIVATE_MARKETPLACE_TIMEOUT_MS));

    const { marketplacePrivatePending, setMarketplacePrivateList, setMarketplacePrivatePending } = store.getState();
    const pending = [ ...marketplacePrivatePending, { key, direction } ];

    if (key === 'all') setMarketplacePrivateList({ marketplacePrivatePending: pending });
    else setMarketplacePrivatePending(pending);
};

/**
 * Buys a received open offer: nothing while it is pending, else the safety lock alert, the
 * not-enough-credits alert or the purchase confirmation.
 */
export const buyPrivateMarketplaceOffer = (store: CatalogStoreApi, offer: MarketplaceOfferData) => {
    const { marketplacePrivatePending, marketplacePrivateRenderSerial, setMarketplaceConfirmation } = store.getState();

    if (isPrivateMarketplaceRequestPending(marketplacePrivatePending, offer.offerId)) return;

    const { accountSafetyLocked, credits } = userStore.getState();

    if (accountSafetyLocked) {
        showPrivateMarketplaceAlert('shop.marketplace.safety.lock', 'Unlock your account to buy this offer.');

        return;
    }

    if (credits < offer.price) {
        showMarketplaceNotEnoughCreditsAlert();

        return;
    }

    setMarketplaceConfirmation({ type: MARKETPLACE_PURCHASE_CONFIRM_TYPE_NORMAL, offer, privateListSerial: marketplacePrivateRenderSerial });
};

/**
 * Sent only while the received list is up with the row the confirmation was opened from (`serial`; a
 * rebuilt list disposed that row's button) and the offer is not pending.
 */
export const confirmPrivateMarketplacePurchase = (send: Send, store: CatalogStoreApi, offerId: number, serial: number) => {
    const { marketplacePrivateOpen, marketplacePrivateDirection, marketplacePrivatePending, marketplacePrivateRenderSerial } = store.getState();

    if ((serial !== marketplacePrivateRenderSerial) || !marketplacePrivateOpen || (marketplacePrivateDirection !== 'received') || isPrivateMarketplaceRequestPending(marketplacePrivatePending, offerId)) return;

    sendPrivateMarketplaceRequest(send, store, 'received', offerId, new BuyPrivateMarketplaceOfferComposer({ offerId }));
};

/**
 * Takes back a sent open offer once confirmed, only while the sent list still shows the row it was
 * asked from and neither the offer nor the recall of every offer is pending.
 */
export const takeBackPrivateMarketplaceOffer = (send: Send, store: CatalogStoreApi, offerId: number) => {
    const { marketplacePrivatePending, marketplacePrivateRenderSerial: serial } = store.getState();

    if (isPrivateMarketplaceRequestPending(marketplacePrivatePending, offerId) || isPrivateMarketplaceRequestPending(marketplacePrivatePending, 'all')) return;

    systemStore.getState().showConfirm(privateMarketplaceText('shop.marketplace.my.private.offers', 'My private offers'), privateMarketplaceText('shop.marketplace.recall.item', 'Are you sure you want to recall this item from the marketplace?'), () => {
        const { marketplacePrivateOpen, marketplacePrivateDirection, marketplacePrivatePending: pending, marketplacePrivateRenderSerial } = store.getState();

        if ((serial !== marketplacePrivateRenderSerial) || !marketplacePrivateOpen || (marketplacePrivateDirection !== 'sent') || isPrivateMarketplaceRequestPending(pending, 'all') || isPrivateMarketplaceRequestPending(pending, offerId)) return;

        sendPrivateMarketplaceRequest(send, store, 'sent', offerId, new CancelPrivateMarketplaceOfferComposer({ offerId }));
    });
};

/**
 * Takes back every open sent offer once confirmed (the confirmation says it reaches offers the
 * search hides), only while the button is enabled in the window it was asked from and no recall is
 * pending.
 */
export const recallAllPrivateMarketplaceOffers = (send: Send, store: CatalogStoreApi) => {
    const timers = getPrivateMarketplaceTimers(store);
    const { windows } = timers;
    const { marketplacePrivateDirection, marketplacePrivateOffers, marketplacePrivatePending } = store.getState();

    if (isPrivateMarketplaceRequestPending(marketplacePrivatePending, 'all') || !canRecallAllPrivateMarketplaceOffers(marketplacePrivateDirection, marketplacePrivateOffers, marketplacePrivatePending)) return;

    systemStore.getState().showConfirm(privateMarketplaceText('shop.marketplace.my.private.offers', 'My private offers'), privateMarketplaceText('shop.marketplace.recall.all.items', 'Take back all your open private offers, including offers outside this search?'), () => {
        const { marketplacePrivateOpen, marketplacePrivateDirection: direction, marketplacePrivateOffers: offers, marketplacePrivatePending: pending } = store.getState();

        if ((windows !== timers.windows) || !marketplacePrivateOpen || !canRecallAllPrivateMarketplaceOffers(direction, offers, pending) || isPrivateMarketplaceRequestPending(pending, 'all')) return;

        sendPrivateMarketplaceRequest(send, store, 'sent', 'all', new RecallAllPrivateMarketplaceOffersComposer({}));
    });
};

/**
 * Lets the offer go, alerts not enough credits for 4 and a purchase error for any other failure,
 * then asks for the received list again while it is up.
 */
export const onPrivateMarketplaceBuyResult = (send: Send, store: CatalogStoreApi, result: number, offerId: number) => {
    releasePrivateMarketplaceRequest(store, offerId);

    if (result === PRIVATE_BUY_RESULT_NOT_ENOUGH_CREDITS) showMarketplaceNotEnoughCreditsAlert();
    else if (result !== PRIVATE_BUY_RESULT_OK) showPrivateMarketplaceAlert('catalog.alert.purchaseerror.description', 'There was a problem processing your purchase. Please retry.');

    const { marketplacePrivateOpen, marketplacePrivateDirection } = store.getState();

    if (marketplacePrivateOpen && (marketplacePrivateDirection === 'received')) requestPrivateMarketplaceOffers(send, store, 'received');
};

/**
 * Answers both a take back and the recall of every offer: lets them go, alerts when they were not
 * taken back, then asks for the sent list again while it is up.
 */
export const onPrivateMarketplaceCancelResult = (send: Send, store: CatalogStoreApi, success: boolean, offerIds: readonly number[]) => {
    releasePrivateMarketplaceRequest(store, 'all');

    for (const offerId of offerIds) releasePrivateMarketplaceRequest(store, offerId);

    if (!success) showPrivateMarketplaceAlert('catalog.marketplace.cancel_failed', 'This private offer could not be cancelled.');

    const { marketplacePrivateOpen, marketplacePrivateDirection } = store.getState();

    if (marketplacePrivateOpen && (marketplacePrivateDirection === 'sent')) requestPrivateMarketplaceOffers(send, store, 'sent');
};
