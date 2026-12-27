/**
 * The user-to-user trade's requests and dialog actions (`TradingModel`). Each sends its packet or
 * writes `inventoryStore`.
 *
 * Opening a trade is not here: see `roomUserCommands.startTrading`.
 */
import {
    AcceptTradingComposer,
    AddItemsToTradeComposer,
    AddItemToTradeComposer,
    AddNftToTradeComposer,
    CloseTradingComposer,
    ConfirmAcceptTradingComposer,
    ConfirmDeclineTradingComposer,
    GetNftTradeInventoryComposer,
    RemoveItemFromTradeComposer,
    RemoveNftFromTradeComposer,
    SilverFeeComposer,
    UnacceptTradingComposer,
} from '@nitrodevco/nitro-packets';

import { Send } from '#base/context/communication';
import {
    canAddToTrading,
    getInventoryFurniItemsForTrade,
    getSelectedFurniGroup,
    hasTradingOffer,
    INVENTORY_FURNI_CATEGORY_GUILD_FURNI,
    INVENTORY_FURNI_CATEGORY_POSTER,
    INVENTORY_TRADE_MAX_ITEMS,
    INVENTORY_TRADING_COUNTDOWN_SECONDS,
    INVENTORY_TRADING_STATE_CANCELLED,
    INVENTORY_TRADING_STATE_COMPLETED,
    INVENTORY_TRADING_STATE_CONFIRMED,
    INVENTORY_TRADING_STATE_CONFIRMING,
    INVENTORY_TRADING_STATE_COUNTDOWN,
    INVENTORY_TRADING_STATE_READY,
    INVENTORY_TRADING_STATE_RUNNING,
    InventoryFurniGroup,
    InventoryFurniItem,
    inventoryStore,
    InventoryTradingUserSetup,
    isWeb3Trading,
    peekInventoryFurni,
} from '#base/context/inventory';
import { notificationStore } from '#base/context/notifications';
import { systemStore } from '#base/context/system';

import { updateInventoryFurniLocks } from './inventoryCommands';

/** The key an offered item is compared by, to tell whether it joins a stack already in the trade. */
const getTradeStackKey = (item: Pick<InventoryFurniItem, 'isWallItem' | 'typeId' | 'category' | 'stuffData'>): string => {
    if (item.category === INVENTORY_FURNI_CATEGORY_POSTER) return `${item.typeId}poster${item.stuffData.getLegacyString()}`;

    if (item.category === INVENTORY_FURNI_CATEGORY_GUILD_FURNI) return String(item.typeId);

    return `${item.isWallItem ? 'I' : 'S'}${item.typeId}`;
};

/** The same key for a group already in the trade, so the two can be compared. */
const getTradeGroupStackKey = (group: InventoryFurniGroup): string => {
    const item = peekInventoryFurni(group);

    return item ? getTradeStackKey(item) : `group${group.id}`;
};

/** The handler that looked the names up has already swapped the sides. */
export const startInventoryTrading = (ownUser: InventoryTradingUserSetup, otherUser: InventoryTradingUserSetup) => {
    inventoryStore.getState().startTrading(ownUser, otherUser);
    // A trade that opens with nothing in it still clears whatever locks the last one left.
    updateInventoryFurniLocks();
};

/** A web3 trade being confirmed is past the point of cancelling. */
export const requestCancelTrading = (send: Send) => {
    const { tradingState, tradingRequiredSilverFee, tradingOwnUser, tradingOtherUser } = inventoryStore.getState();

    if (isWeb3Trading(tradingRequiredSilverFee, tradingOwnUser, tradingOtherUser) && (tradingState === INVENTORY_TRADING_STATE_CONFIRMED)) return;

    send(new CloseTradingComposer({}));
};

/**
 * A trade that is running and not yet completed is cancelled first. The dialog goes either way, and
 * the furni locks with it.
 */
export const closeInventoryTrading = (send: Send) => {
    const { tradingActive, tradingState, setTradingState, stopTrading } = inventoryStore.getState();

    if (!tradingActive) return;

    if ((tradingState !== INVENTORY_TRADING_STATE_READY) && (tradingState !== INVENTORY_TRADING_STATE_COMPLETED)) {
        requestCancelTrading(send);
        setTradingState(INVENTORY_TRADING_STATE_CANCELLED);
    }

    stopTrading();
    updateInventoryFurniLocks();
};

/**
 * A non-groupable item goes in one at a time. Groupable ones pass `canAddToTrading` first: nothing
 * goes in once the user has accepted, and a tenth stack only where it joins one of the nine already
 * offered.
 */
const requestAddItemsToTrading = (send: Send, itemIds: readonly number[], core: InventoryFurniItem) => {
    if (!itemIds.length) return;

    if (!core.groupable) {
        send(new AddItemToTradeComposer({ itemId: itemIds[itemIds.length - 1] }));

        return;
    }

    const { tradingOwnUser } = inventoryStore.getState();

    if (!canAddToTrading(tradingOwnUser, tradingOwnUser.accepts, getTradeStackKey(core), getTradeGroupStackKey)) return;

    if (itemIds.length === 1) send(new AddItemToTradeComposer({ itemId: itemIds[0] }));
    else send(new AddItemsToTradeComposer({ itemIds }));
};

/** An offer that would take a trade past `INVENTORY_TRADE_MAX_ITEMS`. */
export const showTooManyTradeItemsAlert = () => {
    const { getLocalizationValue, showAlert } = systemStore.getState();

    showAlert(getLocalizationValue('trading.items.too_many_items.title'), getLocalizationValue('trading.items.too_many_items.desc'));
};

/**
 * Offers up to `count` unlocked tradeable items of the selected group, unless that would put more
 * than 1500 of the user's items in the trade, which is an alert instead.
 *
 * Returns what goes back into the amount field: how many were offered, 1 after the alert, and
 * undefined to leave the field as it is.
 */
export const offerSelectedFurniToUserTrade = (send: Send, count: number): number | undefined => {
    const { tradingOwnUser } = inventoryStore.getState();
    const group = getSelectedFurniGroup(inventoryStore.getState());

    if (!group) return undefined;

    const items = getInventoryFurniItemsForTrade(group, count);

    if (!items.length) return undefined;

    const itemIds = items.map(item => item.id);
    const ownItemCount = tradingOwnUser.groups.reduce((total, held) => total + held.items.length, 0);

    if ((ownItemCount + itemIds.length) > INVENTORY_TRADE_MAX_ITEMS) {
        showTooManyTradeItemsAlert();

        return 1;
    }

    requestAddItemsToTrading(send, itemIds, items[0]);

    return itemIds.length;
};

/**
 * Takes back the slot's offer: a furni group by its last item's strip id, or, past the groups, that
 * entry of the side's NFT list. Nothing comes out once the user has accepted.
 */
export const requestRemoveItemFromTrading = (send: Send, slotIndex: number) => {
    const { tradingOwnUser } = inventoryStore.getState();

    if (tradingOwnUser.accepts) return;

    if (slotIndex >= tradingOwnUser.groups.length) {
        requestRemoveNftFromTrading(send, slotIndex - tradingOwnUser.groups.length);

        return;
    }

    const group = tradingOwnUser.groups[slotIndex];
    const item = group ? peekInventoryFurni(group) : undefined;

    if (!item) return;

    send(new RemoveItemFromTradeComposer({ itemId: item.id }));
};

/** What the collectibles page may offer from. */
export const requestNftTradeInventory = (send: Send) => send(new GetNftTradeInventoryComposer({}));

export const requestAddNftsToTrading = (send: Send, assetIds: readonly number[]) => {
    if (!assetIds.length) return;

    send(new AddNftToTradeComposer({ assetIds }));
};

/** A slot past the furni groups names one of the side's NFTs, which comes out by its asset id. */
export const requestRemoveNftFromTrading = (send: Send, nftIndex: number) => {
    const { tradingOwnUser } = inventoryStore.getState();

    if (tradingOwnUser.accepts) return;

    const asset = tradingOwnUser.nftItems[nftIndex];

    if (!asset) return;

    send(new RemoveNftFromTradeComposer({ assetId: asset.assetId }));
};

export const requestAcceptTrading = (send: Send) => send(new AcceptTradingComposer({}));
export const requestUnacceptTrading = (send: Send) => send(new UnacceptTradingComposer({}));

/** The state moves before the packet goes, as in Flash. */
export const requestConfirmAcceptTrading = (send: Send) => {
    inventoryStore.getState().setTradingState(INVENTORY_TRADING_STATE_CONFIRMED);
    send(new ConfirmAcceptTradingComposer({}));
};

export const requestConfirmDeclineTrading = (send: Send) => send(new ConfirmDeclineTradingComposer({}));

/** One silver of the user's own into the trade's fee, or one back out. */
export const addTradingSilverFee = (send: Send, add: boolean) => send(new SilverFeeComposer({ add }));

let countdownTimer: ReturnType<typeof setInterval> | undefined;

export const cancelTradingConfirmCountdown = () => {
    if (countdownTimer === undefined) return;

    clearInterval(countdownTimer);
    countdownTimer = undefined;
};

/** Three ticks a second apart while the trade sits in `COUNTDOWN`; the third moves it to `CONFIRMING`. */
export const startTradingConfirmCountdown = () => {
    const { setTradingCountdown, setTradingState } = inventoryStore.getState();

    cancelTradingConfirmCountdown();
    setTradingCountdown(INVENTORY_TRADING_COUNTDOWN_SECONDS);

    countdownTimer = setInterval(() => {
        const { tradingState, tradingCountdown } = inventoryStore.getState();

        // The trade left the countdown under us (cancelled, or the other side changed its offer).
        if (tradingState !== INVENTORY_TRADING_STATE_COUNTDOWN) {
            cancelTradingConfirmCountdown();

            return;
        }

        const next = tradingCountdown - 1;

        setTradingCountdown(next);

        if (next > 0) return;

        cancelTradingConfirmCountdown();
        setTradingState(INVENTORY_TRADING_STATE_CONFIRMING);
    }, 1000);
};

/** The trade becomes the one-line strip. */
export const minimizeInventoryTrading = () => inventoryStore.getState().setTradingMinimized(true);

/** Back to the furni page, and the full dialog with it. */
export const restoreInventoryTrading = () => {
    inventoryStore.getState().setTradingMinimized(false);
    systemStore.getState().showWindow('inventory', { tab: 'furni' });
};

/**
 * A trade survives the user changing tab: it is only minimised while the tab is neither furni nor
 * collectibles. Cancelling belongs to a sub page change (the wired trade taking the dock), not a tab
 * change.
 */
export const minimizeTradingForTab = (tab: string) => {
    const { tradingActive, setTradingMinimized } = inventoryStore.getState();

    if (!tradingActive) return;

    setTradingMinimized((tab !== 'furni') && (tab !== 'collectibles'));
};

/** Shutting the inventory closes a trade that is not being confirmed. */
export const closeTradingWithInventory = (send: Send) => {
    const { tradingActive, tradingState, tradingRequiredSilverFee, tradingOwnUser, tradingOtherUser } = inventoryStore.getState();

    if (!tradingActive) return;

    // A web3 trade waiting on its confirmation is minimised rather than closed, and the user is told
    // where it went.
    if (isWeb3Trading(tradingRequiredSilverFee, tradingOwnUser, tradingOtherUser) && (tradingState === INVENTORY_TRADING_STATE_CONFIRMED)) {
        const { getLocalizationValue } = systemStore.getState();

        minimizeInventoryTrading();
        notificationStore.getState().addNotification(getLocalizationValue('tradingdialog.minimize_web3'), 'info', 'icon_curator_stamp_large_png');

        return;
    }

    closeInventoryTrading(send);
};

/**
 * Accept, take it back, or confirm, by the state. Accepting while the other side offers nothing
 * raises a scam warning, and the accept still goes out.
 */
export const pressTradingAccept = (send: Send) => {
    const { tradingState, tradingOwnUser, tradingOtherUser } = inventoryStore.getState();

    if (tradingState === INVENTORY_TRADING_STATE_RUNNING) {
        if (!hasTradingOffer(tradingOtherUser) && !tradingOwnUser.accepts) {
            const { getLocalizationValue, showAlert } = systemStore.getState();

            showAlert(getLocalizationValue('inventory.trading.notification.title'), getLocalizationValue('inventory.trading.warning.other_not_offering'));
        }

        if (tradingOwnUser.accepts) requestUnacceptTrading(send);
        else requestAcceptTrading(send);

        return;
    }

    if (tradingState === INVENTORY_TRADING_STATE_CONFIRMING) requestConfirmAcceptTrading(send);
};

/** Cancel while the trade runs, decline while it is being confirmed. */
export const pressTradingCancel = (send: Send) => {
    const { tradingState } = inventoryStore.getState();

    if (tradingState === INVENTORY_TRADING_STATE_RUNNING) requestCancelTrading(send);
    else if (tradingState === INVENTORY_TRADING_STATE_CONFIRMING) requestConfirmDeclineTrading(send);
};
