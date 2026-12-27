/**
 * The catalogue's room ad calls. A purchase is sent as a room ad when the offer bought is the one
 * the room ads page selected (`roomAdPurchaseData.offerId`).
 */
import { ICatalogNode } from '@nitrodevco/nitro-api';
import { GetRoomAdPurchaseInfoComposer, PurchaseFromCatalogComposer, PurchaseRoomAdMessageComposer, RoomAdPurchaseInitiatedComposer } from '@nitrodevco/nitro-packets';
import { StoreApi } from 'zustand';

import { CATALOG_ROOM_AD_PURCHASE_DATA_DEFAULTS, CatalogRoomAdExtension, CatalogStore } from '#base/context/catalog';
import { Send } from '#base/context/communication';
import { systemStore } from '#base/context/system';

/**
 * Asks which rooms the user may advertise. The last answer is dropped first, so the widget acts on
 * this request's answer.
 */
export const getRoomAdsPurchaseInfo = (send: Send, store: StoreApi<CatalogStore>) => {
    store.getState().setRoomAdPurchaseInfo(undefined);

    send(new GetRoomAdPurchaseInfoComposer({}));
};

export const ROOM_AD_CATALOG_PAGE = 'room_ad';

/**
 * Opens the normal catalogue on the room ads page with the event to extend, which
 * `useCatalogPageRequest` hands to `applyRoomAdExtension`.
 */
export const openCatalogRoomAdsExtendPage = (roomAdExtension: CatalogRoomAdExtension) => {
    const { hideWindow, showWindow } = systemStore.getState();

    hideWindow('builders_catalog');
    showWindow('catalog', { pageName: ROOM_AD_CATALOG_PAGE, roomAdExtension });
};

const findNodeByPageName = (node: ICatalogNode, pageName: string): ICatalogNode | undefined => {
    if (node.pageName === pageName) return node;

    for (const child of node.children) {
        const found = findNodeByPageName(child, pageName);

        if (found) return found;
    }

    return undefined;
};

/**
 * Holds the event as an extension in the room the user is in. A room ads page already up is asked
 * for its rooms again, since it will not start over to read the data. Flash compares with
 * `lastPageRequestId`; the page shown stands in for it.
 */
export const applyRoomAdExtension = (send: Send, store: StoreApi<CatalogStore>, extension: CatalogRoomAdExtension) => {
    const { setRoomAdPurchaseData, rootNode, activePageId } = store.getState();

    setRoomAdPurchaseData({
        ...CATALOG_ROOM_AD_PURCHASE_DATA_DEFAULTS,
        name: extension.name,
        extended: true,
        extendedFlatId: extension.flatId,
        description: extension.description,
        flatId: extension.flatId,
        roomName: extension.roomName,
        expirationTime: extension.expirationTime,
        categoryId: extension.categoryId,
    });

    const node = rootNode ? findNodeByPageName(rootNode, ROOM_AD_CATALOG_PAGE) : undefined;

    if (node && (node.pageId === activePageId)) getRoomAdsPurchaseInfo(send, store);
};

/** The buy button of a `ROOM_INITIATE_PURCHASE` purchase widget was pressed. */
export const sendRoomAdPurchaseInitiatedEvent = (send: Send) => send(new RoomAdPurchaseInitiatedComposer({}));

/**
 * A plain `PurchaseFromCatalog`, unless the offer is the room ad being bought: then the room ad
 * purchase, which counts as an extension only while the running ad has not expired.
 */
export const purchaseProduct = (send: Send, store: StoreApi<CatalogStore>, pageId: number, offerId: number, extraParam: string = '', quantity: number = 1) => {
    const { roomAdPurchaseData, updateRoomAdPurchaseData } = store.getState();

    if (!roomAdPurchaseData || (roomAdPurchaseData.offerId !== offerId)) {
        send(new PurchaseFromCatalogComposer({ pageId, offerId, extraParam, quantity }));

        return;
    }

    let extended = roomAdPurchaseData.extended;

    if (extended && roomAdPurchaseData.expirationTime && (roomAdPurchaseData.expirationTime.getTime() < Date.now())) {
        extended = false;

        updateRoomAdPurchaseData({ extended });
    }

    send(new PurchaseRoomAdMessageComposer({
        pageId,
        offerId,
        flatId: roomAdPurchaseData.flatId,
        name: roomAdPurchaseData.name ?? '',
        extended,
        description: roomAdPurchaseData.description,
        categoryId: roomAdPurchaseData.categoryId,
    }));
};
