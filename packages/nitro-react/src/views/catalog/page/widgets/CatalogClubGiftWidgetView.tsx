/**
 * The club gifts (`clubGiftWidget` in `layout_club_gifts`), redrawn whenever the gift info or a pick
 * changes. A month is 31 days. The gifts are listed in the order the server sent them, only those
 * with a product, product data and gift data.
 */
import { CatalogPricingModelEnum, IPurchasableOffer } from '@nitrodevco/nitro-api';
import { IClubGiftData } from '@nitrodevco/nitro-packets';
import { Template, TemplateItem } from '@nitrodevco/nitro-theme';
import { useEffect } from 'react';

import { requestClubGiftInfo } from '#base/commands';
import { useCatalogClubActions, useCatalogStore } from '#base/context/catalog';
import { useWebSocketContext } from '#base/context/communication';
import { useTranslation } from '#base/context/system';
import { ClubSubscription, useOwnClubSubscription } from '#base/context/user';
import { useTemplateLibrary } from '#base/theme';
import { getOfferProduct } from '#base/utils';

import { CatalogProductIconView } from '../../CatalogProductIconView';
import { CATALOG_LIBRARY, catalogTemplateId } from '../catalogTemplates';
import { useCatalogWidgetView } from '../catalogWidgetView';

const DAYS_IN_MONTH = 31;

type Translate = ReturnType<typeof useTranslation>;

/**
 * A length of days as text: `days` is the rest of a 31 day month, `months` the whole ones. A month
 * or more takes the `.long` text.
 */
const daysText = (t: Translate, key: string, days: number) => t((days >= DAYS_IN_MONTH) ? `${key}.long` : key, '', {
    days: String(days % DAYS_IN_MONTH),
    months: String(Math.trunc(days / DAYS_IN_MONTH)),
});

interface ClubGiftItemState {
    giftsAvailable: number;
    subscription: ClubSubscription;
    t: Translate;
    onSelect: () => void;
}

/**
 * One gift's row (`club_gift_list_item`). `select_button` is enabled only for a selectable gift
 * while gifts are available.
 *
 * The requirement text is `catalog.club_gift.<vip|club>_missing[.long]` for a gift not selectable
 * yet with days still missing (against the past VIP days for a VIP gift, the past HC and VIP days
 * for the others), `catalog.club_gift.selectable` for one that can be taken while gifts are
 * available, and nothing otherwise.
 *
 * As in Flash, `club_gift_preview` never shows, as `showPreview` is never called.
 */
const clubGiftItem = (templates: Record<string, Template>, offer: IPurchasableOffer, gift: IClubGiftData, state: ClubGiftItemState): TemplateItem => {
    const { giftsAvailable, subscription, t, onSelect } = state;
    const product = getOfferProduct(offer);
    const productData = product?.productData;
    const isBundle = (offer.pricingModel === CatalogPricingModelEnum.Bundle);
    const isMulti = (offer.pricingModel === CatalogPricingModelEnum.Multi);
    const missingDays = gift.isVip
        ? (gift.daysRequired - subscription.pastVipDays)
        : (gift.daysRequired - (subscription.pastClubDays + subscription.pastVipDays));

    let requirement = '';

    if (!gift.isSelectable && (missingDays > 0)) requirement = daysText(t, `catalog.club_gift.${gift.isVip ? 'vip' : 'club'}_missing`, missingDays);
    else if (giftsAvailable > 0) requirement = t('catalog.club_gift.selectable');

    return {
        key: String(offer.offerId),
        from: templates[catalogTemplateId('club_gift_list_item')],
        bindings: {
            gift_name: { caption: productData?.name ?? '' },
            gift_desc: { caption: productData?.description ?? '' },
            months_required: { caption: requirement },
            vip_icon: { visible: gift.isVip },
            select_button: { disabled: !(gift.isSelectable && (giftsAvailable > 0)), onPointerTap: onSelect },
            image: isBundle
                ? { asset: 'habbo-catalog-com-ctlg_pic_deal_icon_narrow', pivot: 'center' }
                : {
                        children: product && (
                            <CatalogProductIconView
                                product={product}
                                width={52}
                                height={46}
                            />
                        ),
                    },
            multiContainer: { visible: isMulti && !!product },
            multiCounter: { caption: product ? `x${product.productCount}` : '' },
        },
    };
};

export const CatalogClubGiftWidgetView = () => {
    const giftInfo = useCatalogStore(x => x.clubGiftInfo);
    const subscription = useOwnClubSubscription();
    const { setClubGiftConfirmation } = useCatalogClubActions();
    const { send } = useWebSocketContext();
    const t = useTranslation();
    const templates = useTemplateLibrary(CATALOG_LIBRARY);

    useEffect(() => {
        requestClubGiftInfo(send);
    }, [ send ]);

    const giftsAvailable = giftInfo?.giftsAvailable ?? 0;
    const daysUntilNextGift = giftInfo?.daysUntilNextGift ?? 0;

    let info: string;

    if (giftsAvailable > 0) info = t('catalog.club_gift.available', '', { amount: String(giftsAvailable) });
    else if (daysUntilNextGift > 0) info = t('catalog.club_gift.days_until_next', '', { days: String(daysUntilNextGift) });
    else if (subscription.clubDays > 0) info = t('catalog.club_gift.not_available');
    else info = t('catalog.club_gift.no_club');

    const items = (templates && giftInfo)
        ? giftInfo.offers.flatMap((offer) => {
                const gift = giftInfo.giftData.get(offer.offerId);

                if (!gift || !getOfferProduct(offer)?.productData) return [];

                return [ clubGiftItem(templates, offer, gift, { giftsAvailable, subscription, t, onSelect: () => setClubGiftConfirmation(offer) }) ];
            })
        : [];

    useCatalogWidgetView(templates && {
        template: 'clubGiftWidget',
        bindings: {
            info_text: { caption: info },
            past_club_days: { caption: daysText(t, 'catalog.club_gift.past_club', subscription.pastClubDays + subscription.pastVipDays) },
            past_vip_days: { caption: daysText(t, 'catalog.club_gift.past_vip', subscription.pastVipDays) },
            gift_list: { items },
        },
    });

    return null;
};
