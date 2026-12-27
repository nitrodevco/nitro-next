import { useState } from 'react';

import { buyMarketplaceTokens, releaseMarketplaceOfferItems } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useInventoryMarketplaceActions } from '#base/context/inventory';
import { TemplateWindow } from '#base/theme';

/**
 * The marketplace token offer (`buy_marketplace_tokens_xml`), centred. Buying keeps the offer
 * waiting; a not-enough-credits answer gives it up, and cancel and close release it.
 *
 * The info text reads its values through its `${key}` caption, from the window's `parameters`.
 */
interface InventoryBuyMarketplaceTokensViewProps {
    price: number;
    count: number;
}

export const InventoryBuyMarketplaceTokensView = ({ price, count }: InventoryBuyMarketplaceTokensViewProps) => {
    const { send } = useWebSocketContext();
    const { setMarketplaceView } = useInventoryMarketplaceActions();

    // Releases the items, which takes this window with it.
    const [ frame ] = useState(() => ({ id: 'inventory-buy-marketplace-tokens', centered: true, rememberPosition: false, onClose: releaseMarketplaceOfferItems }));

    const buy = () => {
        buyMarketplaceTokens(send);
        setMarketplaceView(undefined);
    };

    return (
        <TemplateWindow
            id="habbo-inventory-com/buy_marketplace_tokens_xml"
            frame={frame}
            parameters={{
                'inventory.marketplace.buy_tokens.info': { price: String(price), count: String(count), free: String(count - 1) },
                'inventory.marketplace.buy_tokens.buy': { price: String(price) },
            }}
            bindings={{
                buy_tokens_button: { onPointerTap: buy },
                cancel_buy_tokens_button: { onPointerTap: releaseMarketplaceOfferItems },
            }}
        />
    );
};
