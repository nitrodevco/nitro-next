/**
 * The VIP offers (`VipBuyCatalogWidget`). `CatalogVipGiftWidgetView` is the same widget with
 * `isGift`; no shipped layout has its container.
 */
import { useEffect } from 'react';

import { buyVipOffer, giftVipOffer, openClientLink, requestClubOffers } from '#base/commands';
import { CLUB_OFFERS_SOURCE_VIP_BUY, CLUB_OFFERS_SOURCE_VIP_GIFT, useCatalogStore, useCatalogStoreApi } from '#base/context/catalog';
import { useWebSocketContext } from '#base/context/communication';
import { useConfigData, useTranslation } from '#base/context/system';
import { getPurseClubType, useOwnClubSubscription } from '#base/context/user';
import { useTemplateLibrary } from '#base/theme';
import { getClubOffersToShow } from '#base/utils';

import { vipBuyItem } from '../../club/vipBuyItem';
import { CatalogWidgetProps } from '../CatalogPageRegistry';
import { CATALOG_LIBRARY } from '../catalogTemplates';
import { useCatalogWidgetView } from '../catalogWidgetView';

/** Underlines every link's text, and nothing else. */
const underlineLinks = (html: string): string => html.replace(/(<a\b[^>]*>)([\s\S]*?)(<\/a>)/gi, '$1<u>$2</u>$3');

/** The first `<a href>` of a text; an `event:` link comes without the prefix. */
const firstLink = (html: string): string | undefined => {
    const href = /<a\b[^>]*\bhref\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(html);
    const link = href ? (href[1] ?? href[2]) : undefined;

    return link?.startsWith('event:') ? link.substring(6) : link;
};

interface VipBuyProps extends CatalogWidgetProps {
    isGift: boolean;
}

const useVipBuy = ({ page, isGift }: VipBuyProps) => {
    const offers = useCatalogStore(x => x.clubOffers);
    const subscription = useOwnClubSubscription();
    const config = useConfigData();
    const store = useCatalogStoreApi();
    const { send } = useWebSocketContext();
    const t = useTranslation();
    const templates = useTemplateLibrary(CATALOG_LIBRARY);

    useEffect(() => {
        requestClubOffers(send, store, isGift ? CLUB_OFFERS_SOURCE_VIP_GIFT : CLUB_OFFERS_SOURCE_VIP_BUY);
    }, [ send, store, isGift ]);

    const extend = !!offers && (getPurseClubType(subscription) === 2) && !isGift;
    const days = String((subscription.clubPeriods * 31) + subscription.clubDays);
    const shown = offers ? getClubOffersToShow(offers, config, isGift).filter(offer => offer.vip) : [];
    const hccenterLink = offers ? underlineLinks(t('catalog.vip.buy.hccenter', 'catalog.vip.buy.hccenter')) : undefined;
    const link = hccenterLink && firstLink(hccenterLink);

    useCatalogWidgetView(templates && {
        bindings: {
            vip_title: extend ? { caption: '${catalog.vip.extend.title}' } : {},
            vip_info: extend ? { caption: t('catalog.vip.extend.info', '', { days }) } : {},
            item_list_vip: { items: shown.map(offer => vipBuyItem(offer, page, { templates, config, t, onBuy: () => buyVipOffer(store, offer, page), onGift: () => giftVipOffer(store, offer, page) })) },
            hccenter_link: (hccenterLink !== undefined)
                ? { caption: hccenterLink, onPointerTap: link ? () => openClientLink(send, link) : undefined }
                : {},
        },
    });
};

export const CatalogVipBuyWidgetView = ({ page, tags }: CatalogWidgetProps) => {
    useVipBuy({ page, tags, isGift: false });

    return null;
};

export const CatalogVipGiftWidgetView = ({ page, tags }: CatalogWidgetProps) => {
    useVipBuy({ page, tags, isGift: true });

    return null;
};
