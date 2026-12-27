/**
 * Selling from the inventory (`MarketplaceModel`). State is `InventoryMarketplaceSlice`; the dialogs
 * are `views/inventory/marketplace`.
 *
 * `sell` asks whether the user may sell; a yes locks the group's sellable items and opens the offer
 * dialog. Posting asks for confirmation, then sends `MakeOffer`, or `MakePrivateMarketplaceOffer`
 * when the offer names a friend. Every way out releases the locks and takes down what the offer had
 * open; the alerts come after and release nothing.
 */
import { BuyMarketplaceTokensComposer, GetMarketplaceCanMakeOfferComposer, GetMarketplaceConfigurationComposer, GetMarketplaceItemStatsComposer, MakeOfferComposer, MakePrivateMarketplaceOfferComposer } from '@nitrodevco/nitro-packets';

import { Send } from '#base/context/communication';
import { getSelectedFurniGroup, INVENTORY_FURNI_CATEGORY_POSTER, InventoryFurniGroup, InventoryFurniItem, inventoryStore } from '#base/context/inventory';
import { configInteger, systemDialogFrameId, systemStore } from '#base/context/system';
import { userStore } from '#base/context/user';
import { MARKETPLACE_FURNI_TYPE_FLOOR, MARKETPLACE_FURNI_TYPE_WALL, MARKETPLACE_MAKE_OFFER_RESULT_NOT_TRADEABLE, MARKETPLACE_MAKE_OFFER_RESULT_OK, MARKETPLACE_STATS_CATEGORY_FLOOR, MARKETPLACE_STATS_CATEGORY_UNIQUE, MARKETPLACE_STATS_CATEGORY_WALL, MarketplaceItemStats } from '#base/utils';

const DEFAULT_BULK_OFFER_LIMIT = 500;

/** The result codes of `MarketplaceCanMakeOfferResult`. */
const CAN_MAKE_OFFER_OK = 1;
const CAN_MAKE_OFFER_NO_TRADING_PRIVILEGE = 2;
const CAN_MAKE_OFFER_NO_TRADING_PASS = 3;
const CAN_MAKE_OFFER_NO_TOKENS = 4;
const CAN_MAKE_OFFER_CANCELLED = 5;
const CAN_MAKE_OFFER_TRADING_LOCK = 6;

/** 500 when `marketplace.bulkOfferLimit` is unset. */
const getBulkOfferLimit = () => {
    const limit = configInteger('marketplace.bulkOfferLimit', 0);

    return (limit > 0) ? limit : DEFAULT_BULK_OFFER_LIMIT;
};

const getGroup = (groupId: number): InventoryFurniGroup | undefined => inventoryStore.getState().furniGroups.find(group => group.id === groupId);

/** The first unlocked sellable item. */
export const getInventoryFurniOneForSelling = (group: InventoryFurniGroup): InventoryFurniItem | undefined => group.items.find(item => !item.locked && item.sellable);

/** The dialog id of the offer's confirmation. */
let confirmationId: number | undefined;

const isConfirming = () => systemStore.getState().dialogs.some(dialog => dialog.id === confirmationId);

/** Closes the confirmation and dialog, unlocks the offer's items and forgets the offer. */
export const releaseMarketplaceOfferItems = () => {
    const { marketplaceOfferItems, marketplaceOfferGroupId, setFurniItemLocks, setMarketplaceOfferItems, setMarketplaceOfferGroupId, setMarketplaceView } = inventoryStore.getState();

    if (confirmationId !== undefined) systemStore.getState().closeDialog(confirmationId);

    confirmationId = undefined;
    setMarketplaceView(undefined);

    if (marketplaceOfferItems && (marketplaceOfferGroupId !== -1)) setFurniItemLocks(marketplaceOfferItems.map(item => item.id), false);

    setMarketplaceOfferItems(undefined);
    setMarketplaceOfferGroupId(-1);
};

/**
 * Shows the texts of the two keys, with English fallbacks where given. Closing does nothing more, as
 * an offer started since is not the alert's to release.
 */
const showMarketplaceAlert = (title: string, message: string, titleFallback: string = '', messageFallback: string = '') => {
    const { getLocalizationValue, showAlert } = systemStore.getState();

    showAlert(getLocalizationValue(title, titleFallback), getLocalizationValue(message, messageFallback));
};

export const requestMarketplaceConfiguration = (send: Send) => send(new GetMarketplaceConfigurationComposer({}));

/** Asks for the configuration until it has come. */
export const checkMarketplaceInitialization = (send: Send) => {
    if (inventoryStore.getState().marketplaceCategoryInitialized) return;

    requestMarketplaceConfiguration(send);
};

/** One offer at a time: while one is under way, its confirmation comes to the front. */
const startOfferMaking = (send: Send, group: InventoryFurniGroup) => {
    if (inventoryStore.getState().marketplaceOfferGroupId !== -1) {
        if ((confirmationId !== undefined) && isConfirming()) systemStore.getState().bringWindowToFront(systemDialogFrameId(confirmationId));

        return;
    }

    inventoryStore.getState().setMarketplaceOfferGroupId(group.id);

    send(new GetMarketplaceCanMakeOfferComposer({}));
};

/** The furni page's `sell` button. */
export const requestSelectedFurniSelling = (send: Send) => {
    const group = getSelectedFurniGroup(inventoryStore.getState());

    if (!group || !getInventoryFurniOneForSelling(group)) return;

    startOfferMaking(send, group);
};

/** The first locked item, or before the locks the group's first sellable one. */
const getOfferItem = (): InventoryFurniItem | undefined => {
    const { marketplaceOfferItems, marketplaceOfferGroupId } = inventoryStore.getState();

    if (marketplaceOfferItems && marketplaceOfferItems.length) return marketplaceOfferItems[0];

    const group = getGroup(marketplaceOfferGroupId);

    return group ? getInventoryFurniOneForSelling(group) : undefined;
};

const resolveStatsCategory = (item: InventoryFurniItem) => {
    if (item.stuffData.uniqueNumber > 0) return MARKETPLACE_STATS_CATEGORY_UNIQUE;

    return item.isWallItem ? MARKETPLACE_STATS_CATEGORY_WALL : MARKETPLACE_STATS_CATEGORY_FLOOR;
};

/** A poster sends its poster id. */
const requestOfferItemStats = (send: Send) => {
    const item = getOfferItem();

    if (!item) return;

    const category = resolveStatsCategory(item);
    let extraData: string | undefined;

    if (item.category === INVENTORY_FURNI_CATEGORY_POSTER) extraData = item.stuffData ? item.stuffData.getLegacyString() : String(Math.trunc(item.extra));

    inventoryStore.getState().setMarketplaceStatsRequest(category, item.typeId);

    send(new GetMarketplaceItemStatsComposer({ category, furniTypeId: item.typeId, extraData }));
};

/**
 * By result: 1 locks the group's sellable items and opens the dialog for up to the bulk limit; 2, 3
 * and 6 say why the user may not sell; 4 offers tokens; 5 gives up. Ignored when no offer is
 * waiting.
 */
export const proceedMarketplaceOfferMaking = (send: Send, resultCode: number) => {
    const { marketplaceOfferGroupId, marketplaceOfferItems, marketplaceConfiguration, setMarketplaceBuyingTokens, setFurniItemLocks, setMarketplaceOfferItems, setMarketplaceView } = inventoryStore.getState();

    setMarketplaceBuyingTokens(false);

    if ((marketplaceOfferGroupId === -1) || marketplaceOfferItems) return;

    switch (resultCode) {
        case CAN_MAKE_OFFER_OK: {
            const group = getGroup(marketplaceOfferGroupId);

            if (!group) {
                releaseMarketplaceOfferItems();

                return;
            }

            const items = group.items.filter(item => item.sellable && !item.locked);

            setFurniItemLocks(items.map(item => item.id), true);
            setMarketplaceOfferItems(items);

            if (!items.length) {
                releaseMarketplaceOfferItems();

                return;
            }

            setMarketplaceView({ kind: 'make_offer', item: items[0], maxAmount: Math.max(1, Math.min(items.length, getBulkOfferLimit())) });
            requestOfferItemStats(send);

            return;
        }
        case CAN_MAKE_OFFER_NO_TRADING_PRIVILEGE:
            releaseMarketplaceOfferItems();
            showMarketplaceAlert('inventory.marketplace.no_trading_privilege.title', 'inventory.marketplace.no_trading_privilege.info');

            return;
        case CAN_MAKE_OFFER_NO_TRADING_PASS:
            releaseMarketplaceOfferItems();
            showMarketplaceAlert('inventory.marketplace.no_trading_pass.title', 'inventory.marketplace.no_trading_pass.info');

            return;
        case CAN_MAKE_OFFER_NO_TOKENS:
            setMarketplaceView({ kind: 'buy_tokens', price: marketplaceConfiguration.tokenBatchPrice, count: marketplaceConfiguration.tokenBatchSize });

            return;
        case CAN_MAKE_OFFER_CANCELLED:
            releaseMarketplaceOfferItems();

            return;
        case CAN_MAKE_OFFER_TRADING_LOCK:
            releaseMarketplaceOfferItems();
            showMarketplaceAlert('inventory.marketplace.trading_lock.title', 'inventory.marketplace.trading_lock.info');

            return;
    }
};

/** A not-enough-credits answer to this purchase gives up the offer. */
export const buyMarketplaceTokens = (send: Send) => {
    send(new BuyMarketplaceTokensComposer({}));

    inventoryStore.getState().setMarketplaceBuyingTokens(true);
};

/**
 * Sends the price, type and up to `amount` of the locked items' room item ids, and releases the
 * locks. A private offer needs its recipient still to be a friend, else it alerts.
 */
const makeMarketplaceOffer = (send: Send, price: number, amount: number, recipientUserId: number | null) => {
    const items = inventoryStore.getState().marketplaceOfferItems;

    if (!items || !items.length) return;

    const count = Math.max(1, Math.min(amount, items.length));
    const itemRefs = items.slice(0, count).map(item => item.ref);
    const furniType = items[0].isWallItem ? MARKETPLACE_FURNI_TYPE_WALL : MARKETPLACE_FURNI_TYPE_FLOOR;

    if (recipientUserId === null) send(new MakeOfferComposer({ price, furniType, itemRefs }));
    else if (userStore.getState().friends[recipientUserId]) send(new MakePrivateMarketplaceOfferComposer({ price, furniType, itemRefs, recipientUserId }));
    else showMarketplaceAlert('inventory.marketplace.result.title.failure', 'inventory.marketplace.result.7', 'Marketplace offer failed', 'Choose a friend to receive this offer.');

    releaseMarketplaceOfferItems();
};

/**
 * One at a time: OK makes the offer it was opened for, whatever the offer dialog holds since; cancel
 * and close give it up.
 */
export const confirmMarketplaceOffer = (send: Send, message: string, price: number, amount: number, recipientUserId: number | null) => {
    if (isConfirming()) return;

    const { getLocalizationValue, showConfirm } = systemStore.getState();

    confirmationId = showConfirm(getLocalizationValue('inventory.marketplace.confirm_offer.title', 'inventory.marketplace.confirm_offer.title'), message, () => makeMarketplaceOffer(send, price, amount, recipientUserId), { onCancel: releaseMarketplaceOfferItems });
};

/** Result 5 shows `shop.marketplace.item.not.tradeable`. */
export const endMarketplaceOfferMaking = (result: number) => showMarketplaceAlert(
    (result === MARKETPLACE_MAKE_OFFER_RESULT_OK) ? 'inventory.marketplace.result.title.success' : 'inventory.marketplace.result.title.failure',
    (result === MARKETPLACE_MAKE_OFFER_RESULT_NOT_TRADEABLE) ? 'shop.marketplace.item.not.tradeable' : `inventory.marketplace.result.${result}`,
);

/** Only the stats of the furni the dialog asked about are taken. */
export const setMarketplaceOfferItemStats = (stats: MarketplaceItemStats) => {
    const { marketplaceStatsCategory, marketplaceStatsFurniTypeId, marketplaceView, setMarketplaceViewStats } = inventoryStore.getState();

    if ((stats.furniCategoryId !== marketplaceStatsCategory) || (stats.furniTypeId !== marketplaceStatsFurniTypeId)) return;

    if (!marketplaceView) return;

    setMarketplaceViewStats(stats);
};

export const onMarketplaceNotEnoughCredits = () => {
    if (!inventoryStore.getState().marketplaceBuyingTokens) return;

    inventoryStore.getState().setMarketplaceBuyingTokens(false);
    releaseMarketplaceOfferItems();
};
