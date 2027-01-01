/**
 * What the wired trading windows do: chests, contracts, trades, transaction logs, reward
 * notifications and self donation. Each sends its packet and writes `wiredTradingStore`.
 *
 * The wired menu's chests tab uses `openWiredChest`, `requestWiredRoomTransactionLogs` and
 * `requestWiredTransactionDetails` from here.
 *
 * Flash is the specification for every flow; Turbo implements the chest packets.
 */
import { IChestItemType, RoomObjectCategoryEnum, RoomObjectVariableEnum } from '@nitrodevco/nitro-api';
import {
    CloseChestComposer,
    IWiredContractContents,
    IWiredTransactionLogList,
    OpenChestAndGetContentsComposer,
    SelfDonateItemComposer,
    SetChestNotificationPreferencesComposer,
    SetChestNotificationPreferencesComposerType,
    SetChestOptionsComposer,
    SetChestPreferencesComposer,
    SetChestPreferencesComposerType,
    StartAddingToChestComposer,
    UpgradeChestComposer,
    WiredTradeAddDeleteItemsComposer,
    WiredTradeCancelComposer,
    WiredTradeConfirmComposer,
    WiredTransactionGetChestLogsComposer,
    WiredTransactionGetLogDetailsComposer,
    WiredTransactionGetRoomLogsComposer,
    WiredTransactionLogListType,
    WiredUpdateContractComposer,
    WithdrawAllFromChestComposer,
    WithdrawCoinsFromChestComposer,
    WithdrawItemsFromChestComposer,
} from '@nitrodevco/nitro-packets';

import { Send } from '#base/context/communication';
import { getRoom, roomStore } from '#base/context/room';
import { configString, systemStore } from '#base/context/system';
import { userStore } from '#base/context/user';
import {
    WIRED_CHEST_KEY_CAPACITY_LEVEL,
    WIRED_CHEST_KEY_EVERYONE_CAN_OPEN,
    WIRED_CHEST_TYPE_COIN,
    WIRED_TRADE_STATE_ADDING_ITEMS,
    WIRED_TRADE_STATE_CONFIRMED,
    WIRED_TRADE_STATE_CONFIRMING,
    WIRED_TRADE_STATE_COUNTDOWN,
    WIRED_TRADE_STATE_READY,
    WIRED_TRANSACTION_PAGE_SIZE,
    WiredChestFurniData,
    wiredTradingStore,
} from '#base/context/wired-trading';
import { configReader, getFurnitureData } from '#base/utils';

export const WIRED_SELF_DONATION_ENVIRONMENT_IDS = [ 's1', 's2', 'd63', 'dev', 'local' ];
export const WIRED_SELF_DONATION_MAX_AMOUNT = 500;

/** Undefined when the chest is not in the room. */
export const readWiredChestFurniData = (chestId: number): WiredChestFurniData | undefined => {
    const roomObject = getRoom()?.getRoomObject(chestId, RoomObjectCategoryEnum.Floor);

    if (!roomObject?.model) return undefined;

    return {
        data: roomObject.model.getValue<Record<string, string>>(RoomObjectVariableEnum.FurnitureData) ?? {},
        furniTypeId: roomObject.model.getValue<number>(RoomObjectVariableEnum.FurnitureTypeId) ?? 0,
        ownerId: roomObject.model.getValue<number>(RoomObjectVariableEnum.FurnitureOwnerId) ?? 0,
    };
};

export const openWiredChest = (send: Send, chestId: number) => {
    wiredTradingStore.getState().setChestRequested(chestId);

    send(new OpenChestAndGetContentsComposer({ chestId }));
};

/** Tells the server the chest we had open is closed. */
const setWiredChestClosedStatus = (send: Send) => {
    const { chestActiveId, setChestClosed } = wiredTradingStore.getState();

    if (chestActiveId !== 0) send(new CloseChestComposer({ chestId: chestActiveId }));

    setChestClosed();
};

export const closeWiredChest = (send: Send) => {
    wiredTradingStore.getState().hideChestView();

    setWiredChestClosedStatus(send);
};

/**
 * The contents of the chest we asked for are in, so its window opens, unless the chest is not in the
 * room.
 */
export const showWiredChest = (send: Send, chestId: number, chestType: number) => {
    const { setChestOpen, showChestView, setChestFurni } = wiredTradingStore.getState();

    setChestOpen(chestId);

    const furni = readWiredChestFurniData(chestId);

    if (!furni) {
        closeWiredChest(send);

        return;
    }

    showChestView({ chestId, chestType, isOwner: furni.ownerId === userStore.getState().userId, isRoomOwner: roomStore.getState().isRoomOwner });
    setChestFurni(furni);
};

/** The window closes when the viewer may no longer read the chest and it is not open to everyone. */
export const checkWiredChestAccess = (send: Send, canRead: boolean) => {
    const { chestView } = wiredTradingStore.getState();

    if (!chestView || chestView.isOwner || canRead) return;

    if (wiredTradingStore.getState().chestFurni?.data[WIRED_CHEST_KEY_EVERYONE_CAN_OPEN] === '1') return;

    closeWiredChest(send);
};

/** A starter chest's class name has the `wired.chests_starter_infix`. */
export const isWiredStarterChest = (config: Record<string, unknown>, className: string | undefined): boolean => {
    const infix = configReader(config).configString('wired.chests_starter_infix');

    return (infix !== '') && (className !== undefined) && (className.indexOf(infix) !== -1);
};

export const setWiredChestOptions = (send: Send, chestId: number, isLocked: boolean, autoLock: boolean, capacity: number) => send(new SetChestOptionsComposer({ chestId, isLocked, autoLock, capacity }));

/** The server starts the deposit flow (the inventory's "add to chest" mode). */
export const startWiredChestDeposit = (send: Send, chestId: number) => send(new StartAddingToChestComposer({ chestId }));

export const withdrawAllFromWiredChest = (send: Send, chestId: number) => send(new WithdrawAllFromChestComposer({ chestId }));

export const withdrawWiredChestItems = (send: Send, chestId: number, type: IChestItemType, amount: number) => send(new WithdrawItemsFromChestComposer({ chestId, type, amount }));

export const withdrawWiredChestCoins = (send: Send, chestId: number, amount: number) => send(new WithdrawCoinsFromChestComposer({ chestId, amount }));

/** The chest's log, first page. */
export const requestWiredChestLogs = (send: Send, chestId: number) => send(new WiredTransactionGetChestLogsComposer({ chestId, pageSize: WIRED_TRANSACTION_PAGE_SIZE, page: 1 }));

/** The window closes on `ChestPreferencesUpdateSuccess`. */
export const saveWiredChestPreferences = (send: Send, preferences: SetChestPreferencesComposerType) => send(new SetChestPreferencesComposer(preferences));

/** The window closes on `ChestPreferencesUpdateSuccess`. */
export const saveWiredChestNotificationPreferences = (send: Send, preferences: SetChestNotificationPreferencesComposerType) => send(new SetChestNotificationPreferencesComposer(preferences));

/** The window closes on `UpgradeChestResult`. */
export const upgradeWiredChest = (send: Send, chestId: number, amount: number) => send(new UpgradeChestComposer({ chestId, amount }));

/** `wired.<coins|furni>_chest.<name>`, 0 by default. */
export const getWiredChestConfigInteger = (config: Record<string, unknown>, chestType: number, name: string): number => {
    return configReader(config).configInteger(`wired.${(chestType === WIRED_CHEST_TYPE_COIN) ? 'coins' : 'furni'}_chest.${name}`, 0);
};

/**
 * A starter chest's capacity is fixed; otherwise it is the initial capacity plus one upgrade's worth
 * per bought level.
 */
export const getWiredChestMaxCapacity = (config: Record<string, unknown>, chestType: number, isStarterChest: boolean, data: Record<string, string>): number => {
    if (isStarterChest) return getWiredChestConfigInteger(config, chestType, 'starter_capacity');

    const level = parseInt(data[WIRED_CHEST_KEY_CAPACITY_LEVEL] ?? '0', 10) || 0;

    return getWiredChestConfigInteger(config, chestType, 'initial_capacity') + (getWiredChestConfigInteger(config, chestType, 'upgrade_capacity') * level);
};

/** There is nothing to validate, so it goes straight out. */
export const saveWiredContract = (send: Send, contents: IWiredContractContents) => send(new WiredUpdateContractComposer(contents));

/** True when the confirm countdown should start. */
export const acceptWiredTrade = (send: Send): boolean => {
    const { tradeState, setTradeState } = wiredTradingStore.getState();

    if (tradeState !== WIRED_TRADE_STATE_ADDING_ITEMS) return false;

    send(new WiredTradeConfirmComposer({ isFinalConfirm: false }));
    setTradeState(WIRED_TRADE_STATE_COUNTDOWN);

    return true;
};

export const wiredTradeCountdownReady = () => {
    const { tradeState, setTradeState } = wiredTradingStore.getState();

    if (tradeState === WIRED_TRADE_STATE_COUNTDOWN) setTradeState(WIRED_TRADE_STATE_CONFIRMING);
};

export const confirmWiredTrade = (send: Send) => {
    const { tradeState, setTradeState } = wiredTradingStore.getState();

    if (tradeState !== WIRED_TRADE_STATE_CONFIRMING) return;

    send(new WiredTradeConfirmComposer({ isFinalConfirm: true }));
    setTradeState(WIRED_TRADE_STATE_CONFIRMED);
};

/** The server answers with `WiredTradeCancelled`. */
export const cancelWiredTrade = (send: Send) => send(new WiredTradeCancelComposer({}));

/** By the item's inventory id. */
export const removeWiredTradeItem = (send: Send, itemId: number) => {
    if (wiredTradingStore.getState().tradeState !== WIRED_TRADE_STATE_ADDING_ITEMS) return;

    send(new WiredTradeAddDeleteItemsComposer({ isDelete: true, itemIds: [ itemId ] }));
};

/** `sendCancel`: the user walked away, rather than the server ending it. */
export const closeWiredTrade = (send: Send, sendCancel: boolean) => {
    const { tradeRunning, tradeState, closeTrade } = wiredTradingStore.getState();

    if (!tradeRunning) return;

    if ((tradeState !== WIRED_TRADE_STATE_READY) && sendCancel) cancelWiredTrade(send);

    closeTrade();
};

/** A chest log pages by chest id, the room log by page alone. */
export const requestWiredTransactionLogsPage = (send: Send, logs: IWiredTransactionLogList, page: number) => {
    if (Number(logs.logListType) === Number(WiredTransactionLogListType.Chest)) send(new WiredTransactionGetChestLogsComposer({ chestId: logs.logListId, pageSize: WIRED_TRANSACTION_PAGE_SIZE, page }));
    else send(new WiredTransactionGetRoomLogsComposer({ pageSize: WIRED_TRANSACTION_PAGE_SIZE, page }));
};

/**
 * The room's log, for its preview (`WIRED_TRANSACTIONS_PREVIEW_AMOUNT`) and the full log window
 * (`WIRED_TRANSACTION_PAGE_SIZE`).
 */
export const requestWiredRoomTransactionLogs = (send: Send, pageSize: number, page: number) => send(new WiredTransactionGetRoomLogsComposer({ pageSize, page }));

export const requestWiredTransactionDetails = (send: Send, transactionId: number) => send(new WiredTransactionGetLogDetailsComposer({ transactionId }));

/** The `wiredrewards/open/<id>` link; a reward nobody kept is ignored. */
export const openWiredRewardView = (internalId: number) => {
    const { rewardsById, openRewardView } = wiredTradingStore.getState();

    if (!rewardsById[internalId]) return;

    openRewardView(internalId);
};

/** `environment.id` is one of the sandbox hotels. */
export const isWiredSelfDonationAllowed = (): boolean => {
    return WIRED_SELF_DONATION_ENVIRONMENT_IDS.includes(configString('environment.id'));
};

/** The `selfdonation/open` link; nothing outside a sandbox hotel. */
export const openWiredSelfDonation = () => {
    if (!isWiredSelfDonationAllowed()) return;

    systemStore.getState().showWindow('wired_self_donation');
};

/** A failed check is an alert, not a packet. */
export const selfDonateWiredItem = (send: Send, type: IChestItemType | undefined, amount: number) => {
    const system = systemStore.getState();
    const { getLocalizationValue, showAlert } = system;
    const alert = (message: string) => showAlert(getLocalizationValue('wiredfurni.error.title', 'wiredfurni.error.title'), message);

    if (!isWiredSelfDonationAllowed()) {
        alert(getLocalizationValue('selfdonation.sandbox_only', 'Self donation only works in the sandbox environment.'));

        return;
    }

    if (!type) {
        alert(getLocalizationValue('selfdonation.select_item', 'Select a furniture item first.'));

        return;
    }

    if ((amount < 1) || (amount > WIRED_SELF_DONATION_MAX_AMOUNT)) {
        alert(getLocalizationValue('selfdonation.invalid_amount', 'Please enter an amount between 1 and %max%.', { max: String(WIRED_SELF_DONATION_MAX_AMOUNT) }));

        return;
    }

    if (!getFurnitureData(system, type.typeId, type.isWallItem)) {
        alert(getLocalizationValue('selfdonation.invalid_item', 'This item cannot be donated from the sandbox tool.'));

        return;
    }

    send(new SelfDonateItemComposer({ type, amount }));
};

/**
 * The inventory's selection goes into the offer, by inventory item id, while items may still be
 * added. The furni page (`inventoryCommands.offerSelectedFurniToTrade`) checks the item cap before
 * this.
 */
export const requestAddItemsToWiredTrade = (send: Send, itemIds: number[]) => {
    if (wiredTradingStore.getState().tradeState !== WIRED_TRADE_STATE_ADDING_ITEMS) return;

    send(new WiredTradeAddDeleteItemsComposer({ isDelete: false, itemIds }));
};
