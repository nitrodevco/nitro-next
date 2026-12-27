import { useState } from 'react';

import { hasBuilderSecondsLeft, showPurchaseConfirmation } from '#base/commands';
import { useCatalogStoreApi } from '#base/context/catalog';
import { useSystemStore, useTranslation } from '#base/context/system';
import { useTemplateLibrary } from '#base/theme';
import { getOfferProduct, getOfferTranslatedName } from '#base/utils';

import { CatalogWidgetProps } from '../CatalogPageRegistry';
import { CATALOG_LIBRARY, findCatalogListPrototype } from '../catalogTemplates';
import { useCatalogWidgetView } from '../catalogWidgetView';

/**
 * The Builders Club add-ons list (`builderAddonsWidget` in `layout_builders_club_addons`): a copy of
 * the first row of `addons_list` for every offer of the page, its `item_buy` opening the purchase
 * confirmation. A trial user (no seconds left) sees `trial_warning` and every `item_buy` disabled.
 * The membership is read once: as in Flash, the page does not follow later subscription updates.
 */
export const CatalogBuilderAddonsWidgetView = ({ page }: CatalogWidgetProps) => {
    const store = useCatalogStoreApi();
    const [ hasSecondsLeft ] = useState(() => hasBuilderSecondsLeft(store));
    const productData = useSystemStore(x => x.productData);
    const floorItems = useSystemStore(x => x.floorItems);
    const wallItems = useSystemStore(x => x.wallItems);
    const t = useTranslation();
    const templates = useTemplateLibrary(CATALOG_LIBRARY);
    const prototype = findCatalogListPrototype(templates, page, 'addons_list');

    useCatalogWidgetView(prototype && {
        bindings: {
            trial_warning: { visible: !hasSecondsLeft },
            addons_list: {
                items: page.offers.map(offer => ({
                    key: String(offer.offerId),
                    from: prototype,
                    bindings: {
                        item_header: { caption: getOfferTranslatedName(offer, getOfferProduct(offer), { floorItems, wallItems }) ?? productData[offer.localizationId]?.name ?? t(offer.localizationId) },
                        item_price: { caption: offer.priceInCredits.toString() },
                        ...((offer.priceInActivityPoints > 0)
                            ? {
                                    diamonds_icon: { visible: true },
                                    diamonds_price: { visible: true, caption: offer.priceInActivityPoints.toString() },
                                }
                            : {}),
                        item_buy: { disabled: !hasSecondsLeft, onPointerTap: () => showPurchaseConfirmation(store, offer, page.pageId) },
                    },
                })),
            },
        },
    });

    return null;
};
