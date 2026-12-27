/**
 * The catalogue window's packets (`HabboCatalog`): the index, the pages, the lazy offers, a
 * republished catalogue and the four answers to a purchase. Registered with the window's store
 * (`CatalogComponent`).
 *
 * The normal and Builders Club catalogue windows each have their own store and these listeners,
 * where Flash has one `HabboCatalog`. Each store keeps what its own catalogue type sent; what Flash
 * does once (the alerts, and the lazy offer for the page on show) only the active catalogue's store
 * does (`isActiveCatalogType`).
 *
 * The rest of `HabboCatalog`'s listeners are in their own files or wait for the pages and dialogs
 * that read them; each is listed in `drift/known.py`'s `HANDLERS_UNHANDLED` with what it waits for.
 */
import { CatalogTypeEnum, FurnitureTypeEnum, ICatalogNode, IPurchasableOffer } from '@nitrodevco/nitro-api';
import { CatalogIndexMessage, CatalogPageMessage, CatalogPublishedMessage, NotEnoughBalanceMessage, ProductOfferEventMessage, PurchaseErrorMessage, PurchaseNotAllowedMessage, PurchaseOKMessage } from '@nitrodevco/nitro-packets';
import { StoreApi } from 'zustand';

import { createTransitionFromNode, disposePurchaseDialog, resetPlacedOfferData, showCatalogPage, showNotEnoughActivityPointsAlert, showNotEnoughCreditsAlert } from '#base/commands';
import { CatalogStore, CatalogWidgetEventEnum, getCatalogWindowName, isActiveCatalogType } from '#base/context/catalog';
import { catalogPurchaseStore } from '#base/context/catalog-purchase';
import { WebSocketConnection } from '#base/context/communication';
import { notificationStore } from '#base/context/notifications';
import { systemStore, translate as t } from '#base/context/system';
import { findPrivateMarketplaceParent, getOfferProduct, processCatalogOffer, withPrivateMarketplacePages } from '#base/utils';

import { on, subscribeAll } from '../packetSubscriptions';

/** Only code 1 has a description of its own; everything else gets the unknown one. */
const PURCHASE_NOT_ALLOWED_REQUIRES_CLUB = 1;

export const registerCatalogHandlers = (store: StoreApi<CatalogStore>, { subscribe }: WebSocketConnection) => {
    const { setRootNode, setOffersToNodes, setFrontPageItems, setIsBusy, setActivePurchase, setGiveGiftEnabled, setLtdRaffleRunning, resetCatalog } = store.getState();
    /** Whether this window's store handles the alerts and the page on show. */
    const isActive = () => isActiveCatalogType(store.getState().catalogType, systemStore.getState().visibleWindows);

    return subscribeAll(subscribe, [
        /*
         * The catalogue changed on the server, so everything built from it goes. An open catalogue
         * says so in an alert, a closed one in an info bubble: once, from the active catalogue's
         * store, whichever of the two windows was open.
         */
        on(CatalogPublishedMessage, () => {
            const { visibleWindows, hideWindow, showAlert } = systemStore.getState();
            const wasVisible = (!!visibleWindows.catalog || !!visibleWindows.builders_catalog);
            const active = isActive();

            resetCatalog();
            hideWindow(getCatalogWindowName(store.getState().catalogType));

            if (!active) return;

            if (wasVisible) showAlert(t('catalog.alert.published.title'), t('catalog.alert.published.description'), { onClose: () => resetPlacedOfferData() });
            else notificationStore.getState().addNotification(t('catalog.alert.published.description'), 'info', 'if_icon_temp_png');
        }),

        /**
         * The node tree, each node's depth and parent, and every offer's nodes. The normal
         * catalogue's node that holds `marketplace_offers` gets the two private marketplace pages
         * beside it (`withPrivateMarketplacePages`).
         */
        on(CatalogIndexMessage, (data) => {
            if (data.catalogType !== store.getState().catalogType) return;

            const offers: Record<number, ICatalogNode[]> = {};
            const privateMarketplaceParent = (data.catalogType === CatalogTypeEnum.Normal) ? findPrivateMarketplaceParent(data.root) : undefined;

            const getNode = (node: ICatalogNode, depth: number, parent: ICatalogNode | undefined) => {
                node.depth = depth;
                node.parent = parent;

                if (node === privateMarketplaceParent) node.children.splice(0, node.children.length, ...withPrivateMarketplacePages(node, t));

                for (const offerId of node.offerIds) {
                    if (offers[offerId] !== undefined) offers[offerId].push(node);
                    else offers[offerId] = [ node ];
                }

                for (const child of node.children) getNode(child, depth + 1, node);

                return node;
            };

            setRootNode(getNode(data.root, 0, undefined));
            setOffersToNodes(offers);
        }),

        /**
         * The page's offers are built, and the page is shown if it is still the one last asked for
         * (`lastPageRequestId`); the window stops being busy either way.
         */
        on(CatalogPageMessage, (data) => {
            const page = data.page;
            const { catalogType, activePageId } = store.getState();

            if (!page || (page.catalogType !== catalogType)) return;

            const lookup = systemStore.getState();
            const offers: IPurchasableOffer[] = [];

            for (const offer of page.offers) {
                const purchasableOffer = processCatalogOffer(offer, catalogType, lookup);

                if (purchasableOffer) offers.push(purchasableOffer);
            }

            if (page.frontPageItems.length) setFrontPageItems(page.frontPageItems);

            if (page.pageId === activePageId) showCatalogPage(store, page.pageId, page.layout, page.localization, offers, page.offerId, page.acceptSeasonCurrencyAsCredits);

            setIsBusy(false);
        }),

        /**
         * The real offer behind a lazy one (a search hit) or a refreshed limited offer. Its
         * remaining count goes to the page, and the page's widgets are told it is the selected
         * product, with a wall item's extra parameter.
         */
        on(ProductOfferEventMessage, (data) => {
            const { catalogType, activePage } = store.getState();
            const firstProduct = data.offer?.products[0];

            if (!firstProduct || !isActive()) return;

            if (activePage && firstProduct.isUnique) activePage.updateLimitedItemsLeft(data.offer.id, firstProduct.uniqueRemaining);

            const offer = processCatalogOffer(data.offer, catalogType, systemStore.getState());

            if (!offer || !activePage) return;

            offer.page = activePage;

            activePage.dispatchWidgetEvent({ type: CatalogWidgetEventEnum.SELECT_PRODUCT, offer });

            const product = getOfferProduct(offer);

            if (product && (product.productType === FurnitureTypeEnum.Wall)) activePage.dispatchWidgetEvent({ type: CatalogWidgetEventEnum.SET_EXTRA_PARAMETER, parameter: product.extraParam });
        }),

        /**
         * Unless the purchase was a drop into the room (the object mover is still out) or a gift,
         * the dialog's product picture flies to the inventory icon (the me menu's for an effect);
         * then the raffle ends and the dialog closes. Flash also sends `CatalogFurniPurchaseEvent`,
         * which nothing here listens for.
         */
        on(PurchaseOKMessage, () => {
            const { activePurchase, purchaseDialogView, purchaseIconNode } = store.getState();

            if (!activePurchase) return;

            if (!catalogPurchaseStore.getState().isObjectMoverRequested && (purchaseDialogView !== 'gift') && purchaseIconNode) {
                const isEffect = (getOfferProduct(activePurchase.offer)?.productType === FurnitureTypeEnum.Effect);

                createTransitionFromNode(isEffect ? 'HTIE_ICON_MEMENU' : 'HTIE_ICON_INVENTORY', purchaseIconNode);
            }

            setLtdRaffleRunning(false);
            setActivePurchase(undefined);
        }),

        /** The error alert (whose close clears a dropped offer), and the dialog is disposed. */
        on(PurchaseErrorMessage, (data) => {
            if (isActive()) {
                systemStore.getState().showAlert(t('catalog.alert.purchaseerror.title'), t((data.errorCode > 0) ? `catalog.alert.purchaseerror.description.${data.errorCode}` : 'catalog.alert.purchaseerror.description'), { onClose: () => resetPlacedOfferData() });
            }

            disposePurchaseDialog(store);
        }),

        /**
         * Only the alert (whose close clears a dropped offer). The dialog stays as the buy click
         * left it: buy and cancel disabled, the header close to leave by.
         */
        on(PurchaseNotAllowedMessage, (data) => {
            if (!isActive()) return;

            systemStore.getState().showAlert(t('catalog.alert.purchasenotallowed.title'), t((Number(data.errorType) === PURCHASE_NOT_ALLOWED_REQUIRES_CLUB) ? 'catalog.alert.purchasenotallowed.hc.description' : 'catalog.alert.purchasenotallowed.unknown.description'), { onClose: () => resetPlacedOfferData() });
        }),

        /**
         * A not enough credits or activity points alert. The gift dialog's give button works again;
         * the confirmation's buy and cancel stay disabled.
         */
        on(NotEnoughBalanceMessage, (data) => {
            if (isActive()) {
                if (data.notEnoughCredits) showNotEnoughCreditsAlert();
                else if (data.notEnoughActivityPoints) showNotEnoughActivityPointsAlert(data.activityPointType);
            }

            if (store.getState().activePurchase) setGiveGiftEnabled(true);
        }),
    ]);
};
