/**
 * A wired box trading with the user. The offer is kept as the server sent it and grouped where it is
 * shown.
 *
 * This follows Flash; Turbo implements the wired trade packets against it.
 */
import { NitroLogger } from '@nitrodevco/nitro-api';
import { WiredTradeCancelledMessage, WiredTradeCompletedMessage, WiredTradeInitiateMessage, WiredTradeItemsUpdateMessage } from '@nitrodevco/nitro-packets';

import { closeWiredTrade } from '#base/commands';
import { WebSocketConnection } from '#base/context/communication';
import { systemStore } from '#base/context/system';
import { WIRED_TRADE_CANCEL_SILENT, wiredTradingStore } from '#base/context/wired-trading';

import { on, subscribeAll } from '../packetSubscriptions';

export const registerWiredTradeHandlers = ({ send, subscribe }: WebSocketConnection) => {
    const { initiateTrade, setTradeItems } = wiredTradingStore.getState();

    return subscribeAll(subscribe, [
        on(WiredTradeInitiateMessage, (data) => {
            const { requirement } = data;

            if (requirement.rules && !requirement.rules.definition.youGiveRule) {
                NitroLogger.log('Initiated a trade where the user gives nothing - not possible');

                return;
            }

            // An overridden trade goes without a cancel.
            if (data.overridePreviousTrade) closeWiredTrade(send, false);

            initiateTrade(requirement, data.showRequirementsImmediate, data.overridePreviousTrade, data.timeoutSeconds, performance.now());
            // The inventory opens on its furni page, the trade docked under it.
            systemStore.getState().showWindow('inventory', { tab: 'furni' });
        }),

        on(WiredTradeItemsUpdateMessage, data => setTradeItems(data.tradingItems, data.canAccept, data.extra)),

        on(WiredTradeCancelledMessage, (data) => {
            closeWiredTrade(send, false);

            if (data.transactionFailureTypeId === WIRED_TRADE_CANCEL_SILENT) return;

            const { getLocalizationValue, showAlert } = systemStore.getState();
            const reasonKey = `wired_transactions.notification.fail.${data.transactionFailureTypeId}`;

            showAlert(
                getLocalizationValue('wired_transactions.notification.fail.popup.title', 'wired_transactions.notification.fail.popup.title'),
                getLocalizationValue('wired_transactions.notification.fail', '', { reason: getLocalizationValue(reasonKey, reasonKey) }),
            );
        }),

        on(WiredTradeCompletedMessage, () => closeWiredTrade(send, false)),
    ]);
};
