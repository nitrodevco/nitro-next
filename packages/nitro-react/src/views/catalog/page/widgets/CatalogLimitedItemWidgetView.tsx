import { CatalogPricingModelEnum, IPurchasableOffer } from '@nitrodevco/nitro-api';
import { useEffect, useRef, useState } from 'react';

import { requestProductOffer } from '#base/commands';
import { CatalogWidgetEventEnum } from '#base/context/catalog';
import { useWebSocketContext } from '#base/context/communication';
import { useCatalogWidgetEvent } from '#base/hooks';
import { TemplateWindow } from '#base/theme';
import { getOfferProduct } from '#base/utils';

import { CatalogWidgetProps } from '../CatalogPageRegistry';
import { useCatalogWidgetView } from '../catalogWidgetView';

const SUPPLY_REFRESH_PERIOD_MS = 20000;

/** A single-product offer whose product is a unique limited item. */
const isLimitedOffer = (offer: IPurchasableOffer) => ((Number(offer.pricingModel) === Number(CatalogPricingModelEnum.Single)) && !!getOfferProduct(offer)?.isUnique);

/**
 * The supply of a limited edition offer (`limitedItemWidget`, `UniqueLimitedItemWidget`). While a
 * limited offer is selected, the supply is asked for at once and every 20 seconds. As in Flash, the
 * layout's sold-out label is hidden whatever the count.
 *
 * Differs from Flash on purpose: Flash asks again when the answer re-selects the offer, so its
 * refresh runs as fast as the server answers. Here a selection of the offer already shown does not
 * send, which leaves the 20-second refresh as the only repeat.
 */
export const CatalogLimitedItemWidgetView = ({ page }: CatalogWidgetProps) => {
    const [ offer, setOffer ] = useState<IPurchasableOffer | undefined>(undefined);
    const offerRef = useRef<IPurchasableOffer | undefined>(undefined);
    const { send } = useWebSocketContext();

    const update = (next: IPurchasableOffer, refresh: boolean) => {
        const previous = offerRef.current;

        offerRef.current = next;
        setOffer(next);

        if (!isLimitedOffer(next)) return;

        if (refresh && (previous?.offerId !== next.offerId)) requestProductOffer(send, next.offerId);
    };

    useCatalogWidgetEvent(page, CatalogWidgetEventEnum.SELECT_PRODUCT, event => update(event.offer, true));
    useCatalogWidgetEvent(page, CatalogWidgetEventEnum.PRODUCT_OFFER_UPDATED, event => update(event.offer, false));

    const visible = !!offer && isLimitedOffer(offer);
    const offerId = visible ? offer.offerId : -1;

    // The timer runs while a limited offer shows.
    useEffect(() => {
        if (offerId < 0) return;

        const timer = setInterval(() => requestProductOffer(send, offerId), SUPPLY_REFRESH_PERIOD_MS);

        return () => clearInterval(timer);
    }, [ offerId, send ]);

    const product = visible ? getOfferProduct(offer) : undefined;

    useCatalogWidgetView({
        bindings: {
            '': { visible },
            unique_item_overlay_container: {
                children: (
                    <TemplateWindow
                        id="habbo-window-manager-com/unique_item_overlay_supply_xml"
                        bindings={{
                            items_left_count: { caption: String(product?.uniqueLeft ?? 0) },
                            items_total_count: { caption: String(product?.uniqueSize ?? 0) },
                            unique_item_sold_out_bitmap: { visible: false },
                        }}
                    />
                ),
            },
        },
    });

    return null;
};
