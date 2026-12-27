/** The purchase confirmation dialog's buttons and gifting (`PurchaseConfirmationDialog`). */
import { FurnitureTypeEnum } from '@nitrodevco/nitro-api';
import { PurchaseFromCatalogAsGiftComposer } from '@nitrodevco/nitro-packets';
import { StoreApi } from 'zustand';

import { CatalogStore, CatalogWidgetEventEnum } from '#base/context/catalog';
import { catalogPurchaseStore } from '#base/context/catalog-purchase';
import { Send } from '#base/context/communication';
import { notificationStore } from '#base/context/notifications';
import { systemStore } from '#base/context/system';
import { getOfferProduct } from '#base/utils';

import { purchaseGameTokensOffer } from '../game-tokens/gameTokensCommands';
import { habbiconsEnabled, isHabbiconOwned, showHabbiconAlreadyOwnedAlert } from '../habbicons/habbiconCommands';
import { resetPlacedOfferData } from './catalogPlacementCommands';
import { purchaseProduct } from './catalogRoomAdCommands';

type CatalogStoreApi = StoreApi<CatalogStore>;

/** What the gift dialog gives a gift purchase. */
export interface CatalogGiftPurchase {
    readonly receiverName: string;
    readonly message: string;
    /** The box furni: a default box, or the colour picked. */
    readonly boxStuffTypeId: number;
    /** 0 with a default box. */
    readonly boxTypeId: number;
    /** 0 with a default box. */
    readonly ribbonTypeId: number;
    /** Always for a user; a moderator chooses with `show_face_checkbox`. */
    readonly showPurchaserName: boolean;
}

/** The next confirmation opens as a gift. */
export const purchaseWillBeGift = (store: CatalogStoreApi, isGift: boolean) => store.getState().setPurchaseWillBeGift(isGift);

/** A raffle still running when the dialog goes says so in an `ltd` bubble; its result arrives later. */
export const disposePurchaseDialog = (store: CatalogStoreApi) => {
    const { activePurchase, ltdRaffleRunning, setLtdRaffleRunning, setActivePurchase } = store.getState();

    if (!activePurchase) return;

    if (ltdRaffleRunning) {
        setLtdRaffleRunning(false);

        notificationStore.getState().addNotification(systemStore.getState().getLocalizationValue('notification.raffle.ongoing'), 'ltd');
    }

    setActivePurchase(undefined);
};

/** The dropped offer goes too. */
export const closePurchaseDialog = (store: CatalogStoreApi) => {
    resetPlacedOfferData();
    disposePurchaseDialog(store);
};

/**
 * A habbicon is refused while habbicons are off or when owned already. Otherwise the buttons lock
 * until the server answers, the purchase goes out (a room ad when the offer is the one the room ads
 * page is buying), and the page's widgets hear `PURCHASE`. A dialog turned into gifting shows the
 * gift dialog instead.
 *
 * The mint token and NFT offers never open this dialog, so they are not handled.
 */
export const buyFromPurchaseDialog = (send: Send, store: CatalogStoreApi) => {
    const { activePurchase, activePage, setIsPurchasing } = store.getState();

    if (!activePurchase) return;

    if (activePurchase.asGift) {
        showGiftDialog(store);

        return;
    }

    const product = getOfferProduct(activePurchase.offer);

    if (product?.productType === FurnitureTypeEnum.Habbicon) {
        if (!habbiconsEnabled()) return;

        if (isHabbiconOwned(parseInt(product.extraParam, 10))) {
            showHabbiconAlreadyOwnedAlert();

            return;
        }
    }

    setIsPurchasing(true);

    if (activePurchase.isGameTokensOffer) {
        purchaseGameTokensOffer(send, activePurchase.extraParameter);

        return;
    }

    purchaseProduct(send, store, activePurchase.pageId, activePurchase.offer.offerId, activePurchase.extraParameter, activePurchase.quantity);

    activePage?.dispatchWidgetEvent({ type: CatalogWidgetEventEnum.PURCHASE });
};

/**
 * The gift dialog replaces the confirmation. A gift with no box picked gets one of the configured
 * default boxes at random (0 when there are none).
 */
export const showGiftDialog = (store: CatalogStoreApi) => {
    const { giftWrappingConfiguration, openGiftDialog } = store.getState();
    const defaults = giftWrappingConfiguration?.defaultStuffTypes ?? [];

    openGiftDialog(defaults.length ? defaults[Math.floor(Math.random() * defaults.length)] : 0);
};

/** Sends the gift, locks the give button, forgets the receiver and clears any dropped offer. */
export const giveGift = (send: Send, store: CatalogStoreApi, gift: CatalogGiftPurchase) => {
    const { activePurchase, setGiveGiftEnabled } = store.getState();

    if (!activePurchase) return;

    send(new PurchaseFromCatalogAsGiftComposer({
        pageId: activePurchase.pageId,
        offerCode: activePurchase.offer.offerId,
        extraParam: activePurchase.extraParameter,
        recieverName: gift.receiverName,
        message: gift.message,
        boxStuffTypeId: gift.boxStuffTypeId,
        boxTypeId: gift.boxTypeId,
        ribbonTypeId: gift.ribbonTypeId,
        showPurchaserName: gift.showPurchaserName,
    }));

    setGiveGiftEnabled(false);
    catalogPurchaseStore.getState().setGiftReceiver(undefined);
    resetPlacedOfferData();
};
