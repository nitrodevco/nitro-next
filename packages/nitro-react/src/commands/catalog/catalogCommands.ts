/**
 * Loading a catalogue page, building it and opening the purchase confirmation (`HabboCatalog`,
 * `CatalogViewer`). The catalogue store is window-scoped, so each function takes it.
 */
import { CatalogTypeEnum, ICatalogNode, ICatalogPageLocalization, IObjectData, IPurchasableOffer } from '@nitrodevco/nitro-api';
import { GetCatalogPageComposer, GetProductOfferComposer, MarkCatalogNewAdditionsPageOpenedComposer } from '@nitrodevco/nitro-packets';
import { StoreApi } from 'zustand';

import { CATALOG_SEARCH_PAGE_ID, CatalogPage, CatalogStore, PetImageRequest } from '#base/context/catalog';
import { catalogPurchaseStore } from '#base/context/catalog-purchase';
import { Send } from '#base/context/communication';
import { GameTokensOffer } from '#base/context/game-tokens';
import { configBoolean } from '#base/context/system';
import { userStore } from '#base/context/user';
import { calculateBundlePrice, gameTokensOfferAsPurchasableOffer, isPrivateMarketplacePageId, PRIVATE_MARKETPLACE_LAYOUT } from '#base/utils';

import { isHabbiconOfferOwned, showHabbiconAlreadyOwnedAlert } from '../habbicons/habbiconCommands';
import { showNotEnoughActivityPointsAlert, showNotEnoughCreditsAlert } from './catalogClubCommands';
import { cancelMoverOnCatalogToggle, syncPlacedOfferWithPurchase } from './catalogPlacementCommands';
import { disposePurchaseDialog } from './catalogPurchaseFlowCommands';

type CatalogStoreApi = StoreApi<CatalogStore>;

/** Only the visible ones when asked. */
export const getCatalogNodesByOfferId = (offersToNodes: Record<number, ICatalogNode[]>, offerId: number, onlyVisible: boolean = false): ICatalogNode[] => {
    const nodes = offersToNodes[offerId] ?? [];

    return onlyVisible ? nodes.filter(node => node.visible) : nodes;
};

/**
 * Marks the window busy until the page arrives. The private marketplace pages are the client's own:
 * shown at once on `marketplace_private`, with nothing asked of the server.
 */
export const loadCatalogPage = (send: Send, store: CatalogStoreApi, pageId: number, offerId: number) => {
    const { catalogType, setIsBusy, setActivePageId } = store.getState();

    if (isPrivateMarketplacePageId(pageId)) {
        setActivePageId(pageId);
        setIsBusy(false);
        showCatalogPage(store, pageId, PRIVATE_MARKETPLACE_LAYOUT, { imageDatas: [], textDatas: [] }, [], -1, false);

        return;
    }

    if (pageId < 0) return;

    setIsBusy(true);
    setActivePageId(pageId);

    send(new GetCatalogPageComposer({ pageId, offerId, catalogType }));
};

/**
 * The page on show only selects the offer when the server sends it again (unless a link forced a
 * refresh); anything else builds a new page, which selects `offerId` once its widgets are up. A
 * search's page id never matches, so every search builds its page.
 */
export const showCatalogPage = (store: CatalogStoreApi, pageId: number, layoutCode: string, localization: ICatalogPageLocalization, offers: IPurchasableOffer[], offerId: number, acceptSeasonCurrencyAsCredits: boolean, mode: number = -1) => {
    const { activePage, forceRefresh, catalogType, setActivePage } = store.getState();

    if (activePage && !forceRefresh && (mode !== CatalogPage.MODE_SEARCH) && (activePage.pageId === pageId)) {
        if (offerId > -1) activePage.selectOffer(offerId);

        return;
    }

    setActivePage(new CatalogPage(pageId, layoutCode, localization, offers, acceptSeasonCurrencyAsCredits, catalogType, offerId, mode));
};

/**
 * A search result is bought for the first visible page that lists it. The purse is checked first, on
 * the price times the quantity when `multiplePurchaseEnabled` (never in the Builders Club), and an
 * offer it cannot pay for gets the "not enough" alert instead.
 *
 * The gift receiver is the one the caller names, else `giftReceiver`. A purchase marked as a gift
 * opens turned into gifting, and the mark is cleared. A dialog for another offer than the one
 * dropped in the room drops that one.
 *
 * An owned habbicon is refused before anything else. `previewImage` (the pets widgets' pet picture)
 * replaces the product's picture. Club offers and game token offers have their own functions.
 */
export const showPurchaseConfirmation = (store: CatalogStoreApi, offer: IPurchasableOffer, pageId: number, extraParameter: string = '', quantity: number = 1, stuffData: IObjectData | undefined = undefined, userName: string | undefined = undefined, previewImage: PetImageRequest | undefined = undefined) => {
    openPurchaseConfirmation(store, offer, pageId, extraParameter, quantity, stuffData, userName, previewImage, false);
};

/** The same dialog with no purse check; the offer is bought with its localization id. */
export const showGameTokensPurchaseConfirmation = (store: CatalogStoreApi, offer: GameTokensOffer) => {
    openPurchaseConfirmation(store, gameTokensOfferAsPurchasableOffer(offer), -1, offer.localizationId, 1, undefined, undefined, undefined, true);
};

const openPurchaseConfirmation = (store: CatalogStoreApi, offer: IPurchasableOffer, pageId: number, extraParameter: string, quantity: number, stuffData: IObjectData | undefined, userName: string | undefined, previewImage: PetImageRequest | undefined, isGameTokensOffer: boolean) => {
    const { offersToNodes, catalogType, purchaseWillBeGift, setActivePurchase, setPurchaseWillBeGift } = store.getState();
    const { credits, activityPoints } = userStore.getState();

    if (pageId === CATALOG_SEARCH_PAGE_ID) {
        const nodes = getCatalogNodesByOfferId(offersToNodes, offer.offerId, true);

        if (nodes.length) pageId = nodes[0].pageId;
    }

    if (isHabbiconOfferOwned(offer)) {
        showHabbiconAlreadyOwnedAlert();

        return;
    }

    let priceInCredits = offer.priceInCredits;
    let priceInActivityPoints = offer.priceInActivityPoints;

    if ((configBoolean('catalog.multiple.purchase.enabled')) && (catalogType !== CatalogTypeEnum.BuildersClub)) {
        priceInCredits = calculateBundlePrice(true, offer.priceInCredits, quantity);
        priceInActivityPoints = calculateBundlePrice(true, offer.priceInActivityPoints, quantity);
    }

    if ((priceInCredits > 0) && (priceInCredits > credits) && !isGameTokensOffer) {
        showNotEnoughCreditsAlert();

        return;
    }

    if ((priceInActivityPoints > 0) && (priceInActivityPoints > (activityPoints[offer.activityPointType] ?? 0)) && !isGameTokensOffer) {
        showNotEnoughActivityPointsAlert(offer.activityPointType);

        return;
    }

    // A new dialog is built, so a raffle still shown in the old one ends as disposing it would.
    disposePurchaseDialog(store);

    setActivePurchase({
        offer,
        pageId,
        extraParameter,
        quantity,
        stuffData,
        receiverName: userName ?? catalogPurchaseStore.getState().giftReceiver,
        asGift: purchaseWillBeGift,
        previewImage,
        isGameTokensOffer,
    });

    syncPlacedOfferWithPurchase(offer);

    if (purchaseWillBeGift) setPurchaseWillBeGift(false);
};

/**
 * Sent by a finished drag into the room: buys the widget's offer with the extra parameter, quantity
 * and stuff data it collected. These are kept in `purchaseWidgetState` because the drag hid the
 * window and a hidden window's widgets are unmounted; a page without a purchase widget buys nothing.
 */
export const initPurchaseFromPurchaseWidget = (store: CatalogStoreApi) => {
    const { purchaseWidgetState, activePage } = store.getState();

    if (!activePage || !purchaseWidgetState || (purchaseWidgetState.page !== activePage) || !purchaseWidgetState.offer) return;

    if (isHabbiconOfferOwned(purchaseWidgetState.offer)) {
        showHabbiconAlreadyOwnedAlert();

        return;
    }

    showPurchaseConfirmation(store, purchaseWidgetState.offer, activePage.pageId, purchaseWidgetState.additionalParameters, purchaseWidgetState.quantity, purchaseWidgetState.stuffData);
};

/** Sends `MarkCatalogNewAdditionsPageOpened` once for the index that had new additions. */
const markNewAdditionsOpened = (send: Send, store: CatalogStoreApi) => {
    store.getState().setNewAdditionsAvailable(false);
    send(new MarkCatalogNewAdditionsPageOpenedComposer({}));
};

/** The page a new index opens on while it has new additions. */
export const NEW_ADDITIONS_CATALOG_PAGE = 'new_additions';

/**
 * Whether the new index opens on its new additions rather than on the front page, which marks them
 * opened.
 *
 * Not ported: the toolbar's "New" label, which Flash shows and hides again within the one packet.
 */
export const takeCatalogNewAdditions = (send: Send, store: CatalogStoreApi): boolean => {
    const { catalogType, newAdditionsAvailable } = store.getState();

    if (!newAdditionsAvailable || (catalogType !== CatalogTypeEnum.Normal)) return false;
    if (!configBoolean('toolbar.new_additions.notification.enabled') || configBoolean('catalog.new.additions.page.open.disabled')) return false;

    markNewAdditionsOpened(send, store);

    return true;
};

/**
 * An offer still in the mover is cancelled (unless the mover itself hid or showed the window).
 * Opening the window marks new additions opened that the index did not open on.
 */
export const afterCatalogToggle = (send: Send, store: CatalogStoreApi, visible: boolean) => {
    if (!cancelMoverOnCatalogToggle() || !visible) return;

    if (store.getState().newAdditionsAvailable) markNewAdditionsOpened(send, store);
};

/** The server answers with the offer. */
export const requestProductOffer = (send: Send, offerId: number) => send(new GetProductOfferComposer({ offerId }));
