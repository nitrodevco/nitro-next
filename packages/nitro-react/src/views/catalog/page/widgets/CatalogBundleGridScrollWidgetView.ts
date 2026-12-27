import { FurnitureTypeEnum, IPurchasableOffer } from '@nitrodevco/nitro-api';
import { useState } from 'react';

import { CatalogWidgetEventEnum } from '#base/context/catalog';
import { useCatalogWidgetEvent } from '#base/hooks';
import { useTemplateLibrary } from '#base/theme';

import { CatalogWidgetProps } from '../CatalogPageRegistry';
import { CATALOG_LIBRARY } from '../catalogTemplates';
import { useCatalogWidgetView } from '../catalogWidgetView';
import { bundleProductItem } from './catalogGridItem';

/**
 * The products of the page's bundle (`bundleGridScrollWidget` in `layout_single_bundle`), badges
 * left out. A page with exactly one offer has it selected here, as it has no item grid to do it.
 */
export const CatalogBundleGridScrollWidgetView = ({ page }: CatalogWidgetProps) => {
    const [ offer, setOffer ] = useState<IPurchasableOffer | undefined>(undefined);
    const templates = useTemplateLibrary(CATALOG_LIBRARY);

    useCatalogWidgetEvent(page, CatalogWidgetEventEnum.SELECT_PRODUCT, event => setOffer(event.offer));

    useCatalogWidgetEvent(page, CatalogWidgetEventEnum.WIDGETS_INITIALIZED, () => {
        if (page.offers.length === 1) page.events.dispatchEvent({ type: CatalogWidgetEventEnum.SELECT_PRODUCT, offer: page.offers[0] });
    });

    const products = offer ? offer.products.filter(product => (product.productType !== FurnitureTypeEnum.Badge)) : [];

    useCatalogWidgetView(templates && {
        bindings: {
            bundleGrid: { items: products.map((product, index) => bundleProductItem(product, String(index), templates)) },
        },
    });

    return null;
};
