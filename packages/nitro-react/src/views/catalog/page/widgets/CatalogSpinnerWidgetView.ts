import { useState } from 'react';

import { CatalogWidgetSpinnerEvent, useCatalogStore } from '#base/context/catalog';
import { useConfigBoolean, useTranslation } from '#base/context/system';
import { useCatalogWidgetEvent } from '#base/hooks';
import { clamp, getDiscountItemsCount } from '#base/utils';

import { CatalogWidgetProps } from '../CatalogPageRegistry';
import { useCatalogWidgetView } from '../catalogWidgetView';

/** The starting minimum and maximum. */
const MIN_VALUE = 1;
const MAX_VALUE = 100;

/**
 * The quantity picker (`SpinnerCatalogWidget`). Hidden until the product view shows it; with
 * `catalog.multiple.purchase.enabled` off, or on a builders club page, it stays hidden and ignores
 * every event. The purchase and total price widgets read its value.
 *
 * A typed value that is not a number counts as 1 and an emptied field stays empty, where Flash would
 * carry the `NaN` on. The bonus container counts the free items the quantity earns under the bundle
 * discount.
 *
 * The `button_less` and `button_more` pair is never visible, so neither the buttons nor the stepping
 * behind them (all the skipped steps change) are drawn.
 */
export const CatalogSpinnerWidgetView = ({ page }: CatalogWidgetProps) => {
    const [ visible, setVisible ] = useState(false);
    const [ minValue, setMinValue ] = useState(MIN_VALUE);
    const [ maxValue, setMaxValue ] = useState(MAX_VALUE);
    const [ valueText, setValueText ] = useState('1');
    const [ discountItemsCount, setDiscountItemsCount ] = useState(0);
    const ruleset = useCatalogStore(x => x.bundleDiscountRuleset);
    const multiplePurchaseEnabled = (useConfigBoolean('catalog.multiple.purchase.enabled')) && !page.isBuilderPage;
    const bundleDiscountEnabled = !page.isBuilderPage;
    const t = useTranslation();

    /** Clamps and announces the value, shows it unless the field was emptied, and counts the bonus items. */
    const refresh = (next: number, text: string = valueText) => {
        const clamped = clamp(next, minValue, maxValue);

        page.events.dispatchEvent({ type: CatalogWidgetSpinnerEvent.VALUE_CHANGED, value: clamped });

        setValueText(text.length ? clamped.toString() : '');

        if (bundleDiscountEnabled) setDiscountItemsCount(getDiscountItemsCount(ruleset, clamped));
    };

    useCatalogWidgetEvent(page, CatalogWidgetSpinnerEvent.RESET, (event) => {
        if (multiplePurchaseEnabled) refresh(event.value);
    });

    useCatalogWidgetEvent(page, CatalogWidgetSpinnerEvent.SHOW, () => {
        if (multiplePurchaseEnabled) setVisible(true);
    });

    useCatalogWidgetEvent(page, CatalogWidgetSpinnerEvent.HIDE, () => {
        if (multiplePurchaseEnabled) setVisible(false);
    });

    useCatalogWidgetEvent(page, CatalogWidgetSpinnerEvent.SET_MAX, (event) => {
        if (multiplePurchaseEnabled) setMaxValue(event.value);
    });

    useCatalogWidgetEvent(page, CatalogWidgetSpinnerEvent.SET_MIN, (event) => {
        if (multiplePurchaseEnabled) setMinValue(event.value);
    });

    const onInput = (text: string) => {
        const typed = parseInt(text);

        refresh(isNaN(typed) ? 1 : typed, text);
    };

    useCatalogWidgetView({
        template: 'spinnerWidget',
        bindings: {
            '': { visible },
            text_value: { caption: valueText, onChange: onInput, restrict: '0123456789' },
            discountContainer: { visible: discountItemsCount > 0 },
            'promo.info': { caption: t('shop.bonus.items.count', '', { amount: String(discountItemsCount) }) },
        },
    });

    return null;
};
