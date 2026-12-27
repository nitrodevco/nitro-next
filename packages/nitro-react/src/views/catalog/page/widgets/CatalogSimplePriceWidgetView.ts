import { IPurchasableOffer } from '@nitrodevco/nitro-api';
import { useState } from 'react';

import { CatalogWidgetEventEnum } from '#base/context/catalog';
import { useConfigData } from '#base/context/system';
import { useCatalogWidgetEvent } from '#base/hooks';
import { useTemplateLibrary } from '#base/theme';

import { CatalogWidgetProps } from '../CatalogPageRegistry';
import { CATALOG_LIBRARY } from '../catalogTemplates';
import { useCatalogWidgetView } from '../catalogWidgetView';
import { priceBoxItem } from './catalogPrice';

/**
 * The selected offer's price alone (`SimplePriceCatalogWidget`). Without a `room_canvas_container`
 * the price box is placed by `fake_productimage`, right edges and tops aligned; a layout without
 * that element leaves it where `priceDisplayWidget` puts it. The builders club shows no price.
 */
export const CatalogSimplePriceWidgetView = ({ page }: CatalogWidgetProps) => {
    const [ offer, setOffer ] = useState<IPurchasableOffer | undefined>(undefined);
    const templates = useTemplateLibrary(CATALOG_LIBRARY);
    const config = useConfigData();

    useCatalogWidgetEvent(page, CatalogWidgetEventEnum.SELECT_PRODUCT, event => setOffer(event.offer));

    const box = (templates && offer)
        ? priceBoxItem(templates, offer, { config, builder: page.isBuilderPage, placement: { reference: 'fake_productimage', dx: 0, top: true, dy: 0 } })
        : undefined;

    useCatalogWidgetView({ bindings: { '': { added: box ? [ box ] : [] } } });

    return null;
};
