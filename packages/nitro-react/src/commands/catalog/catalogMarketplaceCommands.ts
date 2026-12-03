/**
 * The catalogue's marketplace calls - the public methods of Flash's
 * `catalog/marketplace/MarketPlaceLogic` and the `HabboCatalog` senders they go through
 * (`getPublicMarketPlaceOffers`, `getOwnMarketPlaceOffers`, `buyMarketPlaceOffer`,
 * `redeemExpiredMarketPlaceOffer`, `cancelAllMarketPlaceOffers`, `clearOwnMarketPlaceHistory`,
 * `getMarketplaceItemStats`). Each takes the window's catalogue store, which holds the logic's
 * state (`CatalogMarketplaceSlice`); the answers come back through
 * `handlers/catalog/registerCatalogMarketplaceHandlers`.
 *
 * `HabboCatalog.redeemSoldMarketPlaceOffers` (`RedeemMarketplaceOfferCreditsMessageComposer`) is
 * not here: nothing in this revision of the client calls it - the own items page has no redeem
 * button, and a sold offer's credits are paid out by the server.
 *
 * The private offer list (`UnknownClass_7924a9`, which `MarketPlaceLogic` makes for the first private
 * page) is here too, from `openPrivateMarketplaceOffers` on, as build 128 has it: its requests, its
 * 15-second timers (`unk_a0046d`: the list's, and each pending request's), the search and price order
 * it renders by, the recall of every sent offer, and the answers `registerCatalogMarketplaceHandlers`
 * hands it. The port's `send` reports nothing, so a request is taken as sent: the "could not send"
 * alert (`catalog.marketplace.private.send_failed`) and a load failure at once never show, and a list
 * that does not come fails at its timeout.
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
 * `MarketPlaceLogic.requestOffers`: the search is kept for `refreshOffers`, then sent - build 116's
 * with the offer source, every offer unless the search names one. Returns the offer list's serial as
 * it stood when the search went out, so a view can wait for a newer list.
 */
export const requestMarketplaceOffers = (send: Send, store: CatalogStoreApi, minPrice: number, maxPrice: number, searchString: string, sortType: number, combineUniques: boolean = true, offerSource: number = MARKETPLACE_OFFER_SOURCE_ALL) => {
    const { marketplaceOffersSerial, setMarketplaceSearch } = store.getState();

    setMarketplaceSearch({ minPrice, maxPrice, searchString, sortType, combineUniques, offerSource });

    send(new GetMarketplaceOffersComposer({ minPrice, maxPrice, searchString, sortType, combineUniques, offerSource }));

    return marketplaceOffersSerial;
};

/** `MarketPlaceLogic.refreshOffers`: the last search again, its offer source too. */
export const refreshMarketplaceOffers = (send: Send, store: CatalogStoreApi) => {
    const { minPrice, maxPrice, searchString, sortType, combineUniques, offerSource } = store.getState().marketplaceSearch;

    requestMarketplaceOffers(send, store, minPrice, maxPrice, searchString, sortType, combineUniques, offerSource);
};

/**
 * `MarketPlaceLogic.requestOwnItems`: the own offers of one category. Returns the own list's serial
 * as it stood when the request went out, so a view can wait for a newer list.
 */
export const requestMarketplaceOwnItems = (send: Send, store: CatalogStoreApi, category: number = MARKETPLACE_OWN_CATEGORY_OPEN) => {
    const { marketplaceOwnOffersSerial, setMarketplaceOwnOffersCategory } = store.getState();

    setMarketplaceOwnOffersCategory(category);

    send(new GetMarketplaceOwnOffersComposer({ category }));

    return marketplaceOwnOffersSerial;
};

/** `MarketPlaceLogic.requestItemStats`: which furni the answer is for is kept, and a poster sends its poster id. */
export const requestMarketplaceItemStats = (send: Send, store: CatalogStoreApi, offer: MarketplaceOfferData) => {
    const category = resolveMarketplaceStatsCategory(offer);
    const extraData = isMarketplacePosterItem(offer, systemStore.getState().wallItems) ? offer.extraData : undefined;

    store.getState().setMarketplaceStatsRequest(category, offer.furniId);

    send(new GetMarketplaceItemStatsComposer({ category, furniTypeId: offer.furniId, extraData }));
};

/**
 * `HabboCatalog.showNotEnoughCreditsAlert`. Flash asks whether to open the web shop; this client
 * has no shop to open, so it is the alert with the same texts - as `registerCatalogHandlers`
 * answers `NotEnoughBalanceMessage`.
 */
export const showMarketplaceNotEnoughCreditsAlert = () => {
    const { getLocalizationValue, showAlert } = systemStore.getState();

    showAlert(getLocalizationValue('catalog.alert.notenough.title'), getLocalizationValue('catalog.alert.notenough.credits.description'));
};

/** `MarketPlaceLogic.buyOffer`: a held offer the purse can pay for opens the purchase confirmation. */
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

/** `HabboCatalog.buyMarketPlaceOffer` - the purchase confirmation's buy button. */
export const confirmMarketplacePurchase = (send: Send, offerId: number) => send(new BuyMarketplaceOfferComposer({ offerId }));

/** `MarketPlaceLogic.redeemExpiredOffer`: an own offer is taken back (`CancelMarketplaceOfferMessageComposer`). */
export const redeemExpiredMarketplaceOffer = (send: Send, offerId: number) => send(new CancelMarketplaceOfferComposer({ offerId }));

/** `MarketPlaceLogic.recallAllOffers`. */
export const recallAllMarketplaceOffers = (send: Send) => send(new CancelAllMarketplaceOffersComposer({}));

/** `MarketPlaceLogic.clearOwnHistory`: only a sold or expired category; the answer clears the list if it is still that one. */
export const clearMarketplaceOwnHistory = (send: Send, store: CatalogStoreApi, category: number) => {
    if (!isMarketplaceOwnCategoryClearable(category)) return;

    store.getState().setMarketplacePendingClearCategory(category);

    send(new ClearMarketplaceOwnHistoryComposer({ category }));
};

/** `UnknownClass_7924a9.unk_a0046d`: how long the private list, and each of its requests, is waited for. */
const PRIVATE_MARKETPLACE_TIMEOUT_MS = 15000;

/** `onBuyResult`'s results: bought, and the one the not-enough-credits alert answers; anything else was not bought. */
const PRIVATE_BUY_RESULT_OK = 1;
const PRIVATE_BUY_RESULT_NOT_ENOUGH_CREDITS = 4;

/**
 * The private list's timers of one catalogue store - the list's load (`unk_3d709c`) and each pending
 * request's (`obf_Y2o`'s `timeout`) - and how many times its window was opened (`windows`): a recall
 * confirmed from a window that has closed since does nothing, as Flash checks the button it was asked
 * from, which closing the window disposes.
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

/** `obf_Y2o.has(key)`: whether a request is waiting for its answer under that key - an offer's id, or `'all'`. */
export const isPrivateMarketplaceRequestPending = (pending: readonly PrivateMarketplacePending[], key: PrivateMarketplacePendingKey) => pending.some(entry => entry.key === key);

/**
 * Build 128's `unk_da1fe4`, whether `recall_all_button` is enabled: in the sent list, with an open offer
 * in it, and no request of the sent list - a take back, or the recall itself - waiting for its answer.
 */
export const canRecallAllPrivateMarketplaceOffers = (direction: PrivateMarketplaceDirection, offers: readonly IPrivateMarketplaceOffer[] | undefined, pending: readonly PrivateMarketplacePending[]) => (direction === 'sent')
    && !!offers?.some(offer => offer.status === MARKETPLACE_OFFER_STATUS_ONGOING)
    && !pending.some(entry => entry.direction === 'sent');

/** Build 128's `text`: the hotel's text, its English when the hotel has none or answers the key itself. */
const privateMarketplaceText = (key: string, fallback: string) => {
    const text = systemStore.getState().getLocalizationValue(key, fallback);

    return (text && (text !== key)) ? text : fallback;
};

/** `alert`: under `catalog.marketplace.operation_failed.topic`. */
const showPrivateMarketplaceAlert = (key: string, fallback: string) => systemStore.getState().showAlert(privateMarketplaceText('catalog.marketplace.operation_failed.topic', 'Marketplace'), privateMarketplaceText(key, fallback));

/**
 * `request`: the list of a direction asked for, the one shown dropped - "Loading…" - and waited for
 * 15 seconds, after which the page says it could not load it (`catalog.marketplace.private.load_failed`).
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

/** `open` (`MarketPlaceLogic.unk_acc644`, from `UnknownCatalogWidget_38c375.init`): the list's window is up in a private page, and its list is asked for. */
export const openPrivateMarketplaceOffers = (send: Send, store: CatalogStoreApi, direction: PrivateMarketplaceDirection) => {
    getPrivateMarketplaceTimers(store).windows++;

    store.getState().setMarketplacePrivateList({ marketplacePrivateOpen: true });

    requestPrivateMarketplaceOffers(send, store, direction);
};

/**
 * `close` (`MarketPlaceLogic.unk_51ba33`, the widget disposed with its page): the window and its list
 * go, with build 128's search (`_query = ""`) and the price order its window's `price_sort` held, and the
 * list is no longer waited for. A request that is out stays pending until it is answered or times out.
 */
export const closePrivateMarketplaceOffers = (store: CatalogStoreApi) => {
    clearPrivateMarketplaceLoad(store);

    store.getState().setMarketplacePrivateList({ marketplacePrivateOpen: false, marketplacePrivateOffers: undefined, marketplacePrivateQuery: '', marketplacePrivateSort: 0 });
};

/**
 * Build 128's search (`unk_deb31b`'s `local4`, from `search_button`, Enter in `search_input`,
 * `clear_search`, or the field emptied while a search is on): `_query` is the field's text trimmed and
 * in lower case, and the list renders again filtered by it.
 */
export const searchPrivateMarketplaceOffers = (store: CatalogStoreApi, text: string) => store.getState().setMarketplacePrivateList({ marketplacePrivateQuery: text.trim().toLowerCase() });

/** Build 128's `price_sort` `WE_SELECTED`: the list renders again in the order of that entry. */
export const sortPrivateMarketplaceOffers = (store: CatalogStoreApi, selection: number) => store.getState().setMarketplacePrivateList({ marketplacePrivateSort: selection });

/** `unk_6bd937` (`MarketPlaceLogic.unk_043f33`): a list is shown only while the window is up and asks for that direction. */
export const onPrivateMarketplaceOffers = (store: CatalogStoreApi, direction: PrivateMarketplaceDirection, offers: readonly IPrivateMarketplaceOffer[]) => {
    const { marketplacePrivateOpen, marketplacePrivateDirection, setMarketplacePrivateList } = store.getState();

    if (!marketplacePrivateOpen || (marketplacePrivateDirection !== direction)) return;

    clearPrivateMarketplaceLoad(store);

    setMarketplacePrivateList({ marketplacePrivateOffers: offers, marketplacePrivateLoadFailed: false });
};

/** `unk_6a2701`: a request is no longer waited for. */
const releasePrivateMarketplaceRequest = (store: CatalogStoreApi, key: PrivateMarketplacePendingKey) => {
    const timers = getPrivateMarketplaceTimers(store);
    const { marketplacePrivatePending, setMarketplacePrivatePending } = store.getState();

    clearTimeout(timers.pending.get(key));
    timers.pending.delete(key);

    if (isPrivateMarketplaceRequestPending(marketplacePrivatePending, key)) setMarketplacePrivatePending(marketplacePrivatePending.filter(entry => entry.key !== key));
};

/**
 * `unk_14eafc`: a request sent, and waited for - 15 seconds, after which it is let go and, while the
 * window still shows its direction, that list asked for again. Its button is disabled while it waits;
 * a take back disables `recall_all_button` too, and the recall of every offer renders the list, whose
 * sent rows' buttons it disables.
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
 * `unk_4991f1`: a received open offer's buy - nothing while it is pending, the safety lock's alert
 * (`shop.marketplace.safety.lock`), the not-enough-credits alert, or the purchase confirmation
 * (`MarketPlaceLogic.unk_06c5d6`), which buys it through `confirmPrivateMarketplacePurchase`.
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
 * The purchase confirmation's buy of a private offer - the callback `unk_4991f1` hands it: sent
 * only while the received list is up with the row the confirmation was opened from (`serial`; the
 * list rebuilt since disposed that row's button) and the offer is not pending.
 */
export const confirmPrivateMarketplacePurchase = (send: Send, store: CatalogStoreApi, offerId: number, serial: number) => {
    const { marketplacePrivateOpen, marketplacePrivateDirection, marketplacePrivatePending, marketplacePrivateRenderSerial } = store.getState();

    if ((serial !== marketplacePrivateRenderSerial) || !marketplacePrivateOpen || (marketplacePrivateDirection !== 'received') || isPrivateMarketplaceRequestPending(marketplacePrivatePending, offerId)) return;

    sendPrivateMarketplaceRequest(send, store, 'received', offerId, new BuyPrivateMarketplaceOfferComposer({ offerId }));
};

/**
 * `unk_494a9e` for one offer: a sent open offer taken back once confirmed (`shop.marketplace.my.private.offers`,
 * build 128's `shop.marketplace.recall.item`) - only while the sent list still shows the row it was
 * asked from, and neither the offer nor the recall of every offer is pending.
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
 * Build 128's `unk_494a9e("all")`, `recall_all_button`: every open sent offer taken back once confirmed
 * (`shop.marketplace.recall.all.items`, which says it reaches offers the search hides) - only while the
 * button is enabled (`canRecallAllPrivateMarketplaceOffers`) in the window it was asked from, and the
 * recall is not already pending. The answer is the take back's (`onPrivateMarketplaceCancelResult`).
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
 * `onBuyResult` (`PrivateMarketplaceBuyResultMessage`): the offer let go, the not-enough-credits
 * alert for 4 and build 128's `catalog.alert.purchaseerror.description` for anything but success,
 * then the received list asked for again while it is up.
 */
export const onPrivateMarketplaceBuyResult = (send: Send, store: CatalogStoreApi, result: number, offerId: number) => {
    releasePrivateMarketplaceRequest(store, offerId);

    if (result === PRIVATE_BUY_RESULT_NOT_ENOUGH_CREDITS) showMarketplaceNotEnoughCreditsAlert();
    else if (result !== PRIVATE_BUY_RESULT_OK) showPrivateMarketplaceAlert('catalog.alert.purchaseerror.description', 'There was a problem processing your purchase. Please retry.');

    const { marketplacePrivateOpen, marketplacePrivateDirection } = store.getState();

    if (marketplacePrivateOpen && (marketplacePrivateDirection === 'received')) requestPrivateMarketplaceOffers(send, store, 'received');
};

/**
 * `onCancelResult` (`PrivateMarketplaceCancelResultMessage`, the answer to a take back and to build
 * 128's recall of every offer): the recall and each offer let go, `catalog.marketplace.cancel_failed`
 * when they were not taken back, then the sent list asked for again while it is up.
 */
export const onPrivateMarketplaceCancelResult = (send: Send, store: CatalogStoreApi, success: boolean, offerIds: readonly number[]) => {
    releasePrivateMarketplaceRequest(store, 'all');

    for (const offerId of offerIds) releasePrivateMarketplaceRequest(store, offerId);

    if (!success) showPrivateMarketplaceAlert('catalog.marketplace.cancel_failed', 'This private offer could not be cancelled.');

    const { marketplacePrivateOpen, marketplacePrivateDirection } = store.getState();

    if (marketplacePrivateOpen && (marketplacePrivateDirection === 'sent')) requestPrivateMarketplaceOffers(send, store, 'sent');
};
