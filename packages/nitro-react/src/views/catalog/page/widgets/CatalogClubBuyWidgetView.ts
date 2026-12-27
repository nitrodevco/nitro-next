/**
 * The club offers (`clubBuyWidget` in `layout_club_buy`), asked for with source 0. Until they come
 * the layout's captions stand; then the purse's club type (none, HC, VIP) picks the texts. While
 * `catalog.vip.buy.promo` names months, only offers of those months are listed.
 *
 * `club_link` is left to the page's own link handling (`LAYOUT_LINKS.club_buy`). Flash registers two
 * listeners on it, so one click shows the "leaving the hotel" alert twice; the port shows it once.
 */
import { Template, TemplateBindings, TemplateItem } from '@nitrodevco/nitro-theme';
import { useEffect } from 'react';

import { requestClubOffers, showClubPurchaseConfirmation } from '#base/commands';
import { CLUB_OFFERS_SOURCE_CLUB_BUY, ClubBuyOfferData, useCatalogStore, useCatalogStoreApi } from '#base/context/catalog';
import { useWebSocketContext } from '#base/context/communication';
import { useConfigData, useTranslation } from '#base/context/system';
import { getPurseClubType, useOwnClubSubscription } from '#base/context/user';
import { useTemplateLibrary } from '#base/theme';
import { getClubOffersToShow } from '#base/utils';

import { CatalogWidgetProps } from '../CatalogPageRegistry';
import { CATALOG_LIBRARY, catalogTemplateId } from '../catalogTemplates';
import { useCatalogWidgetView } from '../catalogWidgetView';

type Translate = ReturnType<typeof useTranslation>;

/**
 * One offer (`ClubBuyItem`): `club_buy_vip_item` for a VIP offer, `club_buy_hc_item` otherwise; its
 * `item_buy` opens the purchase confirmation.
 */
const clubBuyItem = (templates: Record<string, Template>, offer: ClubBuyOfferData, t: Translate, onBuy: () => void): TemplateItem => ({
    key: String(offer.offerId),
    from: templates[catalogTemplateId(offer.vip ? 'club_buy_vip_item' : 'club_buy_hc_item')],
    bindings: {
        item_header: { caption: t('catalog.club.item.header', '', { months: String(offer.months) }) },
        item_price: { caption: t('catalog.club.price', '', { price: String(offer.priceCredits) }) },
        item_buy: { onPointerTap: onBuy },
    },
});

export const CatalogClubBuyWidgetView = ({ page }: CatalogWidgetProps) => {
    const offers = useCatalogStore(x => x.clubOffers);
    const subscription = useOwnClubSubscription();
    const config = useConfigData();
    const store = useCatalogStoreApi();
    const { send } = useWebSocketContext();
    const t = useTranslation();
    const templates = useTemplateLibrary(CATALOG_LIBRARY);

    useEffect(() => {
        requestClubOffers(send, store, CLUB_OFFERS_SOURCE_CLUB_BUY);
    }, [ send, store ]);

    const clubType = offers ? getPurseClubType(subscription) : -1;
    const days = String((subscription.clubPeriods * 31) + subscription.clubDays);
    const shown = offers ? getClubOffersToShow(offers, config, false) : [];

    /** The texts for the purse's club type; before the offers, the layout's. */
    const captions = ((): TemplateBindings => {
        switch (clubType) {
            case 0: return {
                club_header: { caption: '${catalog.club.buy.header.none}' },
                club_info: { caption: '${catalog.club.buy.info.none}' },
                club_remaining: { visible: false },
                club_remaining_bg: { visible: false },
            };
            case 1: return {
                club_header: { caption: '${catalog.club.buy.header.hc}' },
                club_info: { caption: '${catalog.club.buy.info.hc}' },
                club_remaining: { caption: t('catalog.club.buy.remaining.hc', '', { days }) },
            };
            case 2: return {
                club_header: { caption: '${catalog.club.buy.header.vip}' },
                club_info: { caption: '${catalog.club.buy.info.vip}' },
                club_remaining: { caption: t('catalog.club.buy.remaining.vip', '', { days }) },
            };
            default: return {};
        }
    })();

    const items = (vip: boolean) => (templates ? shown.filter(offer => (offer.vip === vip)).map(offer => clubBuyItem(templates, offer, t, () => showClubPurchaseConfirmation(store, offer, page.pageId))) : []);

    useCatalogWidgetView(templates && {
        template: 'clubBuyWidget',
        bindings: {
            ...captions,
            item_list_hc: {
                items: [
                    ...((clubType === 2) ? [ { key: 'club_buy_info_item', from: templates[catalogTemplateId('club_buy_info_item')] } ] : []),
                    ...items(false),
                ],
            },
            item_list_vip: { items: items(true) },
        },
    });

    return null;
};
