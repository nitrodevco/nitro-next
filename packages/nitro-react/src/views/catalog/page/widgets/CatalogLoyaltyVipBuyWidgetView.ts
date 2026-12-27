/**
 * The VIP offers for loyalty points (`loyaltyVipBuyWidget` in `layout_loyalty_vip_buy`), asked for
 * with source 6. While `catalog.vip.buy.promo` names months, only those offers are listed.
 * `ctlg_teaserimg_1` is the page's first image, which `LocalizationCatalogWidget` sets.
 */
import { useEffect } from 'react';

import { buyVipOffer, giftVipOffer, requestClubOffers, showVipBenefits } from '#base/commands';
import { CLUB_OFFERS_SOURCE_LOYALTY_VIP_BUY, useCatalogStore, useCatalogStoreApi } from '#base/context/catalog';
import { useWebSocketContext } from '#base/context/communication';
import { useConfigData, useTranslation } from '#base/context/system';
import { getPurseClubType, useOwnClubSubscription } from '#base/context/user';
import { useTemplateLibrary } from '#base/theme';
import { getClubOffersToShow } from '#base/utils';

import { vipBuyItem } from '../../club/vipBuyItem';
import { CatalogWidgetProps } from '../CatalogPageRegistry';
import { CATALOG_LIBRARY } from '../catalogTemplates';
import { useCatalogWidgetView } from '../catalogWidgetView';

export const CatalogLoyaltyVipBuyWidgetView = ({ page }: CatalogWidgetProps) => {
    const offers = useCatalogStore(x => x.clubOffers);
    const subscription = useOwnClubSubscription();
    const config = useConfigData();
    const store = useCatalogStoreApi();
    const { send } = useWebSocketContext();
    const t = useTranslation();
    const templates = useTemplateLibrary(CATALOG_LIBRARY);

    useEffect(() => {
        requestClubOffers(send, store, CLUB_OFFERS_SOURCE_LOYALTY_VIP_BUY);
    }, [ send, store ]);

    const extend = !!offers && (getPurseClubType(subscription) === 2);
    const days = String((subscription.clubPeriods * 31) + subscription.clubDays);
    const shown = offers ? getClubOffersToShow(offers, config, false).filter(offer => offer.vip) : [];

    useCatalogWidgetView(templates && {
        bindings: {
            vip_title: extend ? { caption: '${catalog.vip.extend.title}' } : {},
            vip_info: extend ? { caption: t('catalog.vip.extend.info', '', { days }) } : {},
            item_list_vip: { items: shown.map(offer => vipBuyItem(offer, page, { templates, config, t, onBuy: () => buyVipOffer(store, offer, page), onGift: () => giftVipOffer(store, offer, page) })) },
            // `vip_link` works once the offers have come.
            vip_link: offers ? { onPointerTap: () => showVipBenefits(store) } : {},
        },
    });

    return null;
};
