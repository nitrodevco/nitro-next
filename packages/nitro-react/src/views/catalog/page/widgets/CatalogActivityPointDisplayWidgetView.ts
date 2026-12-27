import { useConfigData, useTranslation } from '#base/context/system';
import { useUserStore } from '#base/context/user';
import { configReader, getCurrencyIconStyle } from '#base/utils';

import { CatalogWidgetProps } from '../CatalogPageRegistry';
import { useCatalogWidgetView } from '../catalogWidgetView';

/**
 * The balance of the page's activity point currency (`ActivityPointDisplayCatalogWidget`), following
 * the purse. The currency is the first activity point type above 0 that any of the page's offers is
 * priced in.
 *
 * As in Flash, only type 2 ever shows: the client reads `[1,2,4].indexOf(type) != 1` as "not
 * visible". The hotel sets no `activitypoint.name.<type>` for type 2.
 */
export const CatalogActivityPointDisplayWidgetView = ({ page }: CatalogWidgetProps) => {
    const type = page.offers.find(offer => (offer.activityPointType > 0))?.activityPointType ?? 0;
    const amount = useUserStore(x => x.activityPoints[type] ?? 0);
    const config = useConfigData();
    const nameKey = configReader(config).configString(`activitypoint.name.${type}`);
    const t = useTranslation();

    // As Flash has it, so only type 2 passes.
    const isVisible = ([ 1, 2, 4 ].indexOf(type) === 1);

    useCatalogWidgetView({
        template: 'activityPointDisplayWidget',
        bindings: ((type < 1) || !isVisible)
            ? { '': { visible: false } }
            : {
                    activity_points_txt: { caption: t('catalog.purchase.youractivitypoints', '', { activitypoints: String(amount), currencyname: t(nameKey, nameKey) }) },
                    activity_point_icon: { style: String(getCurrencyIconStyle(type, config, true)) },
                },
    });

    return null;
};
