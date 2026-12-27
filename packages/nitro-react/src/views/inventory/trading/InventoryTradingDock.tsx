/**
 * The trade docked in the inventory's `subContentArea`: the full dialog, or the strip while
 * minimised. Without a user trade, a running wired trade docks here instead.
 *
 * A tab other than furni or collectibles minimises a user trade rather than ending it, and does
 * nothing to a wired one. Unmounting closes a user trade, unless a web3 trade is waiting on its
 * confirmation, and cancels a wired one. The dock's height comes from `inventoryTradingLayout`, as
 * the dialog's does.
 */
import { useEffect } from 'react';

import { closeTradingWithInventory, closeWiredTrade, minimizeTradingForTab } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useInventoryStore } from '#base/context/inventory';
import { useWiredTradingStore } from '#base/context/wired-trading';
import { Box } from '#base/theme';
import { WiredTradeView } from '#base/views/wired-trading/trade/WiredTradeView';

import { INVENTORY_TRADING_WIDTH, useInventoryTradingDockHeight } from './inventoryTradingLayout';
import { InventoryTradingMinimizedView } from './InventoryTradingMinimizedView';
import { InventoryTradingView } from './InventoryTradingView';

interface InventoryTradingDockProps {
    /** The inventory's selected tab. */
    activeTab: string;
}

export const InventoryTradingDock = ({ activeTab }: InventoryTradingDockProps) => {
    const { send } = useWebSocketContext();
    const tradingActive = useInventoryStore(x => x.tradingActive);
    const tradingMinimized = useInventoryStore(x => x.tradingMinimized);
    const wiredTradeRunning = useWiredTradingStore(x => x.tradeRunning);
    const height = useInventoryTradingDockHeight();

    // A trade survives a tab change: it is only minimised off the furni and collectibles pages.
    useEffect(() => {
        minimizeTradingForTab(activeTab);
    }, [ activeTab ]);

    // Closes the trade on the window going rather than on a packet.
    useEffect(() => () => {
        closeTradingWithInventory(send);
        closeWiredTrade(send, true);
    }, [ send ]);

    if (!tradingActive) {
        if (!wiredTradeRunning) return null;

        return (
            <Box layout={{ position: 'absolute', left: 0, top: 0, width: INVENTORY_TRADING_WIDTH, height }}>
                <WiredTradeView />
            </Box>
        );
    }

    return (
        <Box layout={{ position: 'absolute', left: 0, top: 0, width: INVENTORY_TRADING_WIDTH, height }}>
            {tradingMinimized ? <InventoryTradingMinimizedView /> : <InventoryTradingView />}
        </Box>
    );
};
