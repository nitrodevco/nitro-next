import { useState } from 'react';

import { CatalogWidgetEventEnum } from '#base/context/catalog';
import { useBadgeImageUrl } from '#base/context/system';
import { useCatalogWidgetEvent } from '#base/hooks';

import { CatalogWidgetProps } from '../CatalogPageRegistry';
import { useCatalogWidgetView } from '../catalogWidgetView';

/**
 * The badge the selected offer comes with (`AddOnBadgeViewCatalogWidget`). As in Flash, an offer
 * without a badge leaves the last one showing.
 */
export const CatalogAddOnBadgeViewWidgetView = ({ page }: CatalogWidgetProps) => {
    const [ badgeCode, setBadgeCode ] = useState('');
    const badgeUrl = useBadgeImageUrl();

    useCatalogWidgetEvent(page, CatalogWidgetEventEnum.SELECT_PRODUCT, (event) => {
        if (event.offer.badgeCode) setBadgeCode(event.offer.badgeCode);
    });

    useCatalogWidgetView({
        template: 'addOnBadgeViewWidget',
        bindings: {
            badge: (badgeCode.length > 0) ? { asset: badgeUrl(badgeCode) } : {},
        },
    });

    return null;
};
