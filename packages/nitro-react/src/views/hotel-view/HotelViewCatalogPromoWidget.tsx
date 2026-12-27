/**
 * A catalogue page the hotel promotes (`CatalogPromoWidget`, `CatalogPromoWidgetSmall`), hidden when
 * neither a page nor a picture is configured.
 */
import { hotelViewColorableBindings, HotelViewCommonSettings, hotelViewProperty, useConfigData, useSystemStore, useWindowActions } from '#base/context/system';
import { Box, TemplateBindings, TemplateWindow } from '#base/theme';

import { hotelViewTemplateId } from './hotelViewTemplate';

/** The texts the hotel's widget settings colour; the small layout has none. */
const COLORABLE = [ 'catalog_promo_caption', 'catalog_promo_info', 'catalog_promo_status' ] as const;

/** Each element and the localization prefix of its page's own text. */
const CUSTOM_LOCALIZATIONS = [
    [ 'catalog_promo_caption', 'landing.view.catalog.promo.caption' ],
    [ 'catalog_promo_info', 'landing.view.catalog.promo.info' ],
    [ 'open_page_button', 'landing.view.catalog.open.page' ],
] as const;

export interface HotelViewCatalogPromoWidgetProps {
    small: boolean;
    settings: HotelViewCommonSettings;
}

export const HotelViewCatalogPromoWidget = ({ small, settings }: HotelViewCatalogPromoWidgetProps) => {
    const config = useConfigData();
    const localizations = useSystemStore(x => x.localizations);
    const { hideWindow, showWindow } = useWindowActions();
    const pageName = hotelViewProperty(config, 'landing.view.catalog.promo.target');
    const picture = hotelViewProperty(config, 'landing.view.catalog.promo.image.uri');

    const bindings: TemplateBindings = {
        '': { visible: (pageName !== '') || (picture !== '') },
        picture: { asset: picture },
        open_page_button: {
            onPointerTap: () => {
                // The normal catalogue replaces the Builders Club one.
                hideWindow('builders_catalog');
                showWindow('catalog', { pageName });
            },
        },
    };

    // Only where the page has its own text; otherwise the layout's stays.
    for (const [ name, prefix ] of CUSTOM_LOCALIZATIONS) {
        const key = `${prefix}.${pageName}`;

        if (localizations[key] === undefined) continue;

        bindings[name] = { ...bindings[name], caption: `\${${key}}` };
    }

    return (
        <Box layout={{ flexShrink: 0 }}>
            <TemplateWindow
                id={hotelViewTemplateId(small ? 'catalog_promo_small' : 'catalog_promo')}
                bindings={small ? bindings : hotelViewColorableBindings(settings, COLORABLE, bindings)}
            />
        </Box>
    );
};
