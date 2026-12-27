/**
 * The habbicon purchase confirmation (`HabbiconPurchaseConfirmationView`), for one habbicon or a
 * set. For a set, the value area shows the saving on the habbicons the purchase gives.
 *
 * While a purchase is pending, cancel and close do nothing. Flash also draws the header's close
 * button disabled, which the frame here cannot. A failure enables the buttons again after a delay.
 */
import { useEffect, useState } from 'react';

import { buyHabbicon, buyHabbiconCollection } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { HABBICON_PRICE_CREDITS, HabbiconEntryModel, HabbiconPurchaseConfirmation, HabbiconState, useHabbiconsStore } from '#base/context/habbicons';
import { useConfigData, useTranslation } from '#base/context/system';
import { Region, TemplateBindings, TemplateWindow, TemplateWindows, ThemeImage, useTemplateFrame } from '#base/theme';
import { getCurrencyIconStyle } from '#base/utils';

import { HABBICON_CONFIRMATION_PRICE, habbiconPriceBindings } from './habbiconPrice';
import { fitHabbiconPriceIcons, HABBICON_PURCHASE_CONFIRMATION_TEMPLATE } from './habbiconTemplate';

/** In milliseconds. */
const RETRY_ENABLE_DELAY_MS = 500;
/** The grey square shown for a missing image. */
const MISSING_IMAGE_COLOR = '#8f8f8f';

const isMissingForSetPurchase = (entry: HabbiconEntryModel): boolean => !entry.owned && !entry.favorite && !entry.claimable;

/** Credits when there are any, else the activity points. */
const singlePrice = (credits: number, activityPoints: number): number => ((credits > 0) ? credits : Math.max(0, activityPoints));

/** Credits get a `c`. */
const formatInlinePrice = (price: number, currency: number): string => ((currency === HABBICON_PRICE_CREDITS) ? `${price}c` : price.toString());

export interface HabbiconPurchaseConfirmationViewProps {
    confirmation: HabbiconPurchaseConfirmation;
    onClose: () => void;
}

export const HabbiconPurchaseConfirmationView = ({ confirmation, onClose }: HabbiconPurchaseConfirmationViewProps) => {
    const { send } = useWebSocketContext();
    const t = useTranslation();
    const config = useConfigData();
    const collections = useHabbiconsStore(x => x.shopCollections);
    const request = confirmation.request;
    const preview = useHabbiconsStore(x => ((request.mode === 'habbicon') ? x.previews[request.item.habbiconId] : undefined));
    const [ pending, setPending ] = useState(false);

    // The buttons come back after the delay, one timer per failure.
    useEffect(() => {
        if (!confirmation.failedSeq) return;

        const timeout = setTimeout(() => setPending(false), RETRY_ENABLE_DELAY_MS);

        return () => clearTimeout(timeout);
    }, [ confirmation.failedSeq ]);

    /** Not while a purchase is on its way. */
    const close = () => {
        if (!pending) onClose();
    };

    const confirm = () => {
        if (pending) return;

        setPending(true);

        if (request.mode === 'set') buyHabbiconCollection(send, request.set.collectionId);
        else buyHabbicon(send, request.item.habbiconId);
    };

    const frame = useTemplateFrame({ id: 'habbicon-purchase-confirmation', centered: true, rememberPosition: false, onClose: close });

    // The item's price or the set's, with the big icon of its activity point type.
    const priced = (request.mode === 'habbicon') ? request.item : request.set;
    const activityPointsIconStyle = getCurrencyIconStyle(priced.activityPointType, config, true);
    const price = habbiconPriceBindings(HABBICON_CONFIRMATION_PRICE, priced.priceCredits, priced.priceActivityPoints, activityPointsIconStyle);

    const arrange = (windows: TemplateWindows) => fitHabbiconPriceIcons(windows, HABBICON_CONFIRMATION_PRICE, activityPointsIconStyle);

    let bindings: TemplateBindings;

    if (request.mode === 'habbicon') {
        const item = request.item;
        const collection = collections.find(entry => entry.collectionId === item.collectionId);
        const total = collection?.habbicons.length ?? 0;
        let receiveText: string;

        if (!collection || (total <= 0)) {
            receiveText = t('habbicon_purchase.confirm.habbicon.set', 'Set: %set_name%', { set_name: item.collectionTitle });
        } else {
            const owned = collection.habbicons.filter(entry => (entry.state === HabbiconState.OWNED) || (entry.state === HabbiconState.FAVORITE)).length;

            receiveText = t('habbicon_purchase.confirm.habbicon.progress', 'Progress after buy: %progress% / %total%', { progress: String(Math.trunc(Math.min(total, owned + 1))), total: String(total) });
        }

        bindings = {
            product_name: { caption: item.name },
            description_text: { caption: '${habbicon_purchase.confirm.habbicon.desc}' },
            preview_label: { caption: item.collectionTitle },
            receive_row: { visible: true },
            receive_text: { caption: receiveText },
            normal_price_row: { visible: false },
            discount_row: { visible: false },
            price_label: { caption: '${catalog.purchase.confirmation.dialog.cost}' },
            ...price,
        };
    } else {
        const set = request.set;
        const missing = set.habbicons.filter(isMissingForSetPurchase);
        const setPrice = singlePrice(set.priceCredits, set.priceActivityPoints);
        const individualPrice = missing.reduce((sum, entry) => sum + singlePrice(entry.priceCredits, entry.priceActivityPoints), 0);
        const currency = (set.priceCredits > 0) ? HABBICON_PRICE_CREDITS : set.activityPointType;

        bindings = {
            product_name: { caption: set.title },
            description_text: { caption: t('habbicon_purchase.confirm.set.desc', 'Buy the %set_name% set?', { set_name: set.title }) },
            preview_label: { caption: '${habbicon_purchase.confirm.set.preview}' },
            receive_row: { visible: true },
            receive_text: {
                caption: (missing.length === 1)
                    ? t('habbicon_purchase.confirm.set.receive.one', 'You\'ll receive 1 Habbicon', { count: '1' })
                    : t('habbicon_purchase.confirm.set.receive', 'You\'ll receive %count% Habbicons', { count: String(missing.length) }),
            },
            price_label: { caption: '${habbicon_purchase.confirm.set_price}' },
            ...price,
            normal_price_row: { visible: individualPrice > setPrice },
            normal_price_amount: { caption: formatInlinePrice(individualPrice, currency) },
            discount_row: { visible: (individualPrice - setPrice) > 0 },
            discount_amount: { caption: formatInlinePrice(Math.max(0, individualPrice - setPrice), currency) },
        };
    }

    // The habbicon's preview or the set's icon, else a grey square.
    const image = (request.mode === 'habbicon') ? preview : request.set.icon;

    return (
        <TemplateWindow
            id={HABBICON_PURCHASE_CONFIRMATION_TEMPLATE}
            frame={frame}
            arrange={arrange}
            bindings={{
                ...bindings,
                product_image: {
                    children: image
                        ? (
                                <ThemeImage
                                    texture={image}
                                    bitmap={{ stretchedX: false, stretchedY: false, pivot: 'center' }}
                                    layout={{ position: 'absolute', left: 0, top: 0, width: 40, height: 40 }}
                                />
                            )
                        : (
                                <Region
                                    backgroundColor={MISSING_IMAGE_COLOR}
                                    layout={{ position: 'absolute', left: 0, top: 0, width: 40, height: 40 }}
                                />
                            ),
                },
                cancel_button: { disableSection: pending, onPointerTap: close },
                confirm_button: { disableSection: pending, onPointerTap: confirm },
            }}
        />
    );
};
