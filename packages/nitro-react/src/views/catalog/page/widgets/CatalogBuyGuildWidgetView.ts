import { startGuildPurchase } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';

import { CatalogWidgetProps } from '../CatalogPageRegistry';
import { useCatalogWidgetView } from '../catalogWidgetView';

/**
 * The group front page's buy button (`start_guild_purchase` in `layout_guild_frontpage`): it asks
 * for the group creation info, whose answer opens the group creator, and closes the catalogue.
 */
export const CatalogBuyGuildWidgetView = (_props: CatalogWidgetProps) => {
    const { send } = useWebSocketContext();

    useCatalogWidgetView({
        bindings: {
            start_guild_purchase: { onPointerTap: () => startGuildPurchase(send) },
        },
    });

    return null;
};
