/**
 * The trade as a one-line strip (`inventory_trading_minimized_xml`): `button_continue` goes back to
 * the furni page and the full dialog, `button_cancel` cancels the trade.
 *
 * Shown instead of the dialog while the user is on a tab the trade is not shown on, or a web3 trade
 * is waiting on its confirmation and the inventory was closed under it.
 */
import { requestCancelTrading, restoreInventoryTrading } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { TemplateWindow } from '#base/theme';

export const InventoryTradingMinimizedView = () => {
    const { send } = useWebSocketContext();

    return (
        <TemplateWindow
            id="habbo-inventory-com/inventory_trading_minimized_xml"
            bindings={{
                button_continue: { onPointerTap: restoreInventoryTrading },
                button_cancel: { onPointerTap: () => requestCancelTrading(send) },
            }}
        />
    );
};
