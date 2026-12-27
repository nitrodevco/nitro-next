import { useState } from 'react';

import { CatalogWidgetEventEnum, getCatalogPageImage, getCatalogPageText } from '#base/context/catalog';
import { useConfigValue } from '#base/context/system';
import { useCatalogWidgetEvent } from '#base/hooks';

import { CatalogWidgetProps } from '../CatalogPageRegistry';
import { useCatalogWidgetView } from '../catalogWidgetView';

/**
 * The page's special offer blurb (`SpecialInfoWidget`): an image and a text, both from the page's
 * localization. The whole widget hides for good the first time an offer is selected.
 */
export const CatalogSpecialInfoWidgetView = ({ page }: CatalogWidgetProps) => {
    const [ visible, setVisible ] = useState(true);
    const catalogImageUrl = useConfigValue<string>('asset.urls.catalog') ?? '';

    useCatalogWidgetEvent(page, CatalogWidgetEventEnum.SELECT_PRODUCT, () => setVisible(false));

    const image = getCatalogPageImage(page, 'ctlg_special_img');

    // Blanked here, then filled by the page's localization.
    useCatalogWidgetView({
        template: 'specialInfoWidget',
        bindings: {
            '': { visible },
            ctlg_special_img: { asset: image ? catalogImageUrl.replace('%name%', image) : '' },
            ctlg_special_txt: { caption: getCatalogPageText(page, 'ctlg_special_txt') ?? '' },
        },
    });

    return null;
};
