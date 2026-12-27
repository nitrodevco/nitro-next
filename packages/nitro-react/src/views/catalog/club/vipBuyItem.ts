import { Template, TemplateItem } from '@nitrodevco/nitro-theme';

import { CatalogPage, ClubBuyOfferData } from '#base/context/catalog';
import { useTranslation } from '#base/context/system';
import { clubBuyOfferAsPurchasableOffer } from '#base/utils';

import { catalogTemplateId } from '../page/catalogTemplates';
import { priceDisplayItem } from '../page/widgets/catalogPrice';

/**
 * One `vip_buy_item` (`VipBuyItem`): an offer's header in months, or in days when it has none of
 * months, its price, `item_buy`, and `item_gift` (hidden for an offer that is not giftable), which
 * turns the purchase confirmation into gifting.
 */
export interface VipBuyItemOptions {
    templates: Record<string, Template>;
    config: Record<string, unknown>;
    t: ReturnType<typeof useTranslation>;
    onBuy: () => void;
    onGift: () => void;
}

export const vipBuyItem = (offer: ClubBuyOfferData, page: CatalogPage, options: VipBuyItemOptions): TemplateItem => {
    const { templates, config, t, onBuy, onGift } = options;

    return {
        key: String(offer.offerId),
        from: templates[catalogTemplateId('vip_buy_item')],
        bindings: {
            item_header: {
                caption: (offer.months > 0)
                    ? t('catalog.vip.item.header.months', '', { num_months: String(offer.months) })
                    : t('catalog.vip.item.header.days', '', { num_days: String(offer.extraDays) }),
            },
            item_price: { items: [ priceDisplayItem(templates, clubBuyOfferAsPurchasableOffer(offer, page), { config }) ] },
            item_buy: { onPointerTap: onBuy },
            item_gift: offer.isGiftable ? { onPointerTap: onGift } : { visible: false },
        },
    };
};
