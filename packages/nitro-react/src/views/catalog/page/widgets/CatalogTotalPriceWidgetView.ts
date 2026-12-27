import { IPurchasableOffer } from '@nitrodevco/nitro-api';
import { TemplateBindings } from '@nitrodevco/nitro-theme';
import { useEffect, useState } from 'react';

import { CatalogWidgetEventEnum, CatalogWidgetSpinnerEvent } from '#base/context/catalog';
import { useConfigBoolean, useConfigData } from '#base/context/system';
import { useCatalogWidgetEvent } from '#base/hooks';
import { calculateBundlePrice, CURRENCY_TYPE_SILVER, getCurrencyIconStyle, getSeasonalCurrencyActivityPointType } from '#base/utils';

import { CatalogWidgetProps } from '../CatalogPageRegistry';
import { CatalogWidgetView, useCatalogWidgetView } from '../catalogWidgetView';
import { priceContextOf } from './catalogPrice';

/** A total and the total before the bundle discount, for one `total_left` or `total_right`. */
interface Total {
    raw: number;
    discounted: number;
}

/** The price totals for the offer and quantity; they show for a bulk offer. */
const totalPriceView = (offer: IPurchasableOffer | undefined, quantity: number, seasonal: boolean, config: Record<string, unknown>): CatalogWidgetView => {
    const bindings: TemplateBindings = {
        '': { visible: !!offer?.bundlePurchaseAllowed },
        plus: { visible: false },
        amount_text_left: { visible: false },
        total_left: { visible: false },
        total_right: { visible: false },
        currency_indicator_bitmap_left: { visible: false },
    };
    const totals: Record<string, Total> = {};
    let comboIcon: string | undefined = undefined;

    if (!offer) return { template: 'totalPriceWidget', bindings };

    // A builders club page never gets this far, so the first argument is true.
    const credits: Total = { raw: quantity * offer.priceInCredits, discounted: calculateBundlePrice(true, offer.priceInCredits, quantity) };
    const points: Total = { raw: quantity * offer.priceInActivityPoints, discounted: calculateBundlePrice(true, offer.priceInActivityPoints, quantity) };
    const silver: Total = { raw: quantity * offer.priceInSilver, discounted: calculateBundlePrice(true, offer.priceInSilver, quantity) };

    if (offer.priceInCredits > 0) {
        const side = ((offer.priceInActivityPoints > 0) || (offer.priceInSilver > 0)) ? 'left' : 'right';
        const icon = `currency_indicator_bitmap_${side}`;

        bindings[`amount_text_${side}`] = { visible: true, caption: String(credits.discounted) };
        bindings[icon] = { visible: true, style: String(seasonal ? getCurrencyIconStyle(getSeasonalCurrencyActivityPointType(config), config, true, true) : getCurrencyIconStyle(-1, config, true)) };
        totals[`total_${side}`] = credits;

        if (side === 'left') bindings.plus = { visible: true };
        if (seasonal) comboIcon = icon;
    }

    // The points' or silver's total takes `total_left`, over the credits'.
    if ((offer.priceInActivityPoints > 0) || (offer.priceInSilver > 0)) {
        const total = (offer.priceInSilver > 0) ? silver : points;

        bindings.amount_text_right = { caption: String(total.discounted) };
        bindings.currency_indicator_bitmap_right = { style: String(getCurrencyIconStyle((offer.priceInActivityPoints > 0) ? offer.activityPointType : CURRENCY_TYPE_SILVER, config, true)) };
        totals.total_left = total;
    }

    for (const [ key, total ] of Object.entries(totals)) {
        const shown = (total.raw !== total.discounted);

        bindings[key] = { visible: shown };
        bindings[`${key}/text`] = { caption: shown ? String(total.raw) : '0' };
    }

    return {
        template: 'totalPriceWidget',
        bindings,
        context: { ...priceContextOf(offer), quantity },
        arrange: ({ find }) => {
            if (comboIcon) find(comboIcon)?.setWidth(53);

            for (const key of Object.keys(totals)) {
                const text = find(`${key}/text`);

                if (text) find(`${key}/strike`)?.setWidth(text.width);
            }
        },
    };
};

/**
 * The quantity's total price (`TotalPriceWidget`), shown only for an offer that can be bought in
 * bulk. Credits alone go right; with activity points or silver, credits go left and the points, or
 * without points the silver, go right. An offer with both points and silver shows the silver beside
 * the points' icon, and the points' or silver's total takes `total_left` even when the credits' is
 * there, both as in Flash.
 *
 * `calculateBundlePrice` is just the price times the quantity in this client, so the struck-through
 * undiscounted totals stay hidden.
 */
export const CatalogTotalPriceWidgetView = ({ page }: CatalogWidgetProps) => {
    const [ activeOffer, setActiveOffer ] = useState<IPurchasableOffer | undefined>(undefined);
    const [ quantity, setQuantity ] = useState(1);
    const multiplePurchaseEnabled = (useConfigBoolean('catalog.multiple.purchase.enabled')) && !page.isBuilderPage;
    const config = useConfigData();

    useCatalogWidgetEvent(page, CatalogWidgetSpinnerEvent.VALUE_CHANGED, (event) => {
        if (multiplePurchaseEnabled) setQuantity(event.value);
    });

    useCatalogWidgetEvent(page, CatalogWidgetEventEnum.SELECT_PRODUCT, (event) => {
        if (!multiplePurchaseEnabled) return;

        setActiveOffer(event.offer);
        setQuantity(1);
    });

    useEffect(() => {
        if (multiplePurchaseEnabled) page.events.dispatchEvent({ type: CatalogWidgetEventEnum.TOTAL_PRICE_WIDGET_INITIALIZED });
    }, [ page, multiplePurchaseEnabled ]);

    useCatalogWidgetView(totalPriceView(activeOffer, quantity, page.acceptSeasonCurrencyAsCredits, config));

    return null;
};
