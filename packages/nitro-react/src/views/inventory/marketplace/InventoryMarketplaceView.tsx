import { useInventoryStore } from '#base/context/inventory';

import { InventoryBuyMarketplaceTokensView } from './InventoryBuyMarketplaceTokensView';
import { InventoryMakeMarketplaceOfferView } from './InventoryMakeMarketplaceOfferView';

/**
 * The marketplace's one dialog, the offer or the token purchase, whichever was opened last
 * (`MarketplaceView`). It is its own window, so it stays up when the inventory closes.
 *
 * Not ported: `showNoCredits` (`marketplace_no_credits_xml`), which nothing in this revision calls;
 * a token purchase the user cannot pay only releases the items.
 */
export const InventoryMarketplaceView = () => {
    const view = useInventoryStore(x => x.marketplaceView);

    if (!view) return null;

    if (view.kind === 'make_offer') {
        return (
            <InventoryMakeMarketplaceOfferView
                key={view.item.id}
                item={view.item}
                maxAmount={view.maxAmount}
            />
        );
    }

    return (
        <InventoryBuyMarketplaceTokensView
            price={view.price}
            count={view.count}
        />
    );
};
