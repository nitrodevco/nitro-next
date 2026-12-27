/**
 * The catalogue page that expires first (`ExpiringCatalogPageWidget` and its small variant), hidden
 * while the server names none.
 *
 * Opening a page that has expired lands on the catalogue's front page and brings the reception back,
 * which asks again which page is next. The packet's image name is unused, as in Flash.
 */
import { hotelViewColorableBindings, hotelViewColorableFormat, HotelViewCommonSettings, hotelViewProperty, useConfigData, useSystemStore, useWindowActions } from '#base/context/system';
import { useSecondsClock } from '#base/hooks';
import { Box, CountdownWidget, TemplateBindings, TemplateWindow, TemplateWindows } from '#base/theme';

import { positionAfterAndStretch } from './hotelViewTemplate';

/** The texts the hotel's widget settings colour. */
const COLORABLE = [ 'page_expiry_title', 'page_header_txt', 'page_desc_txt', 'timer_caption_txt' ] as const;

/** The title line runs on from the title. */
const arrangeLarge = (windows: TemplateWindows) => positionAfterAndStretch(windows, 'page_expiry_title', 'hdr_line');

export interface HotelViewExpiringCatalogPageWidgetProps {
    small: boolean;
    settings: HotelViewCommonSettings;
}

export const HotelViewExpiringCatalogPageWidget = ({ small, settings }: HotelViewExpiringCatalogPageWidgetProps) => {
    const page = useSystemStore(x => x.hotelViewExpiringPage);
    const config = useConfigData();
    const now = useSecondsClock();
    const { hideWindow, showWindow } = useWindowActions();
    const pageName = page?.pageName ?? '';
    const seconds = page ? Math.max(0, page.secondsToExpiry - ((now - page.receivedAt) / 1000)) : 0;

    const bindings: TemplateBindings = hotelViewColorableBindings(settings, COLORABLE, {
        // Hidden until the first answer, and while it names no page.
        '': { visible: !!pageName },
        page_header_txt: { caption: `\${landing.view.pageexpiry.page.${pageName}.header}` },
        page_desc_txt: { caption: `\${landing.view.pageexpiry.page.${pageName}.desc}` },
        promo_bitmap: { asset: pageName ? `${hotelViewProperty(config, 'image.library.url')}reception/catalog_teaser_${pageName}.png` : '' },
        countdown_widget: {
            children: (
                <CountdownWidget
                    seconds={seconds}
                    colorableFormat={hotelViewColorableFormat(settings)}
                    layout={{ position: 'absolute', left: 0, top: 0 }}
                />
            ),
        },
        open_catalog_button: {
            onPointerTap: () => {
                // The normal catalogue replaces the Builders Club one.
                hideWindow('builders_catalog');
                showWindow('catalog', { pageName });
            },
        },
    });

    return (
        <Box layout={{ flexShrink: 0 }}>
            <TemplateWindow
                id={small ? 'habbo-friend-bar-com/expiring_catalog_page_small_xml' : 'habbo-friend-bar-com/expiring_catalog_page_xml'}
                bindings={bindings}
                arrange={small ? undefined : arrangeLarge}
            />
        </Box>
    );
};
