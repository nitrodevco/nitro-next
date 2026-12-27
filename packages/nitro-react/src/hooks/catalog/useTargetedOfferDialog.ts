/**
 * The view model of the targeted offer dialog (`TargetedOfferDialogView`), shared by both its
 * layouts. A layout without an element simply does not draw its field.
 * - The illustration is `image.library.url` + `targeted.offer.override.preview_image.<id>`, else the
 *   offer's `imageUrl`, else `targetedoffers/offer_default.png`.
 * - The time left is hidden for an offer that never expires. `targeted.offer.timeleft` is split
 *   around `%timeleft%` into the two labels.
 * - An offer with no credit price is drawn, though the AS3 throws there and never builds the rest of
 *   the window.
 * - A quantity of 0, more than 999 or more than the offer's limit goes back to the last accepted
 *   one. An empty field is accepted as `NaN`, as in the AS3: the prices read `NaN` and buy is
 *   disabled until a number is typed.
 */
import { useState } from 'react';

import { minimizeTargetedOffer, purchaseTargetedOfferCredits, showTargetedOfferConfirmation } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useConfigValue, useTranslation } from '#base/context/system';
import { checkTargetedOfferPurseBalance, TargetedOffer, useTargetedOfferActions, useTargetedOfferStore } from '#base/context/targeted-offers';
import { useOwnCredits, useUserStore } from '#base/context/user';
import { getTargetedOfferTimeLeft } from '#base/utils';

import { useTargetedOfferLocalization } from './useTargetedOfferLocalization';
import { useTargetedOfferTimer } from './useTargetedOfferTimer';

const IMAGE_DEFAULT_URL = 'targetedoffers/offer_default.png';

/** The icon when the offer costs no activity points: diamonds. */
const DEFAULT_ACTIVITY_POINT_TYPE = 5;

/** The most that can be typed, whatever the offer's limit. */
const QUANTITY_MAX = 999;

/** `null` on the view model when the time left is hidden. */
export interface TargetedOfferDialogTimeLeft {
    label1: string;
    time: string;
    label2: string;
}

export interface TargetedOfferDialogModel {
    title: string;
    description: string;
    priceLabel: string;
    priceCredits: string;
    priceActivityPoints: string;
    activityPointType: number;
    illustrationUrl: string;
    timeLeft: TargetedOfferDialogTimeLeft | null;
    /** Empty once the purse covers the quantity. */
    statusText: string;
    quantityVisible: boolean;
    quantityCaption: string;
    getCreditsVisible: boolean;
    buyEnabled: boolean;
    onQuantityChange: (caption: string) => void;
    onClose: () => void;
    onGetCredits: () => void;
    onBuy: () => void;
}

export const useTargetedOfferDialog = (offer: TargetedOffer): TargetedOfferDialogModel => {
    const { send } = useWebSocketContext();
    const t = useTranslation();
    const getLocalization = useTargetedOfferLocalization(offer);
    const credits = useOwnCredits();
    const activityPoints = useUserStore(x => x.activityPoints);
    const quantity = useTargetedOfferStore(x => x.quantity);
    const { setQuantity } = useTargetedOfferActions();
    const imageLibraryUrl = useConfigValue<string>('image.library.url') ?? '';
    const previewOverride = useConfigValue<string>(`targeted.offer.override.preview_image.${offer.id}`) ?? '';
    const secondsRemaining = useTargetedOfferTimer(offer);
    const [ quantityCaption, setQuantityCaption ] = useState(String(quantity));

    let timeLeft: TargetedOfferDialogTimeLeft | null = null;

    if (secondsRemaining !== null) {
        const template = getLocalization('targeted.offer.timeleft');
        const index = Math.max(template.indexOf('%timeleft%'), 0);

        timeLeft = {
            label1: template.slice(0, Math.max(0, index - 1)),
            time: getTargetedOfferTimeLeft(t, secondsRemaining),
            label2: template.slice(index + 10),
        };
    }

    const purseCovers = checkTargetedOfferPurseBalance(offer, credits, activityPoints, quantity);
    const quantityValid = (quantity >= 1) && (quantity <= offer.purchaseLimit);

    const image = previewOverride.length ? previewOverride : (offer.imageUrl.length ? offer.imageUrl : IMAGE_DEFAULT_URL);

    return {
        title: getLocalization(offer.title),
        description: getLocalization(offer.description),
        priceLabel: getLocalization('targeted.offer.price.label'),
        priceCredits: String(quantity * offer.priceInCredits),
        priceActivityPoints: String(quantity * offer.priceInActivityPoints),
        activityPointType: (offer.priceInActivityPoints > 0) ? offer.activityPointType : DEFAULT_ACTIVITY_POINT_TYPE,
        illustrationUrl: `${imageLibraryUrl}${image}`,
        timeLeft,
        statusText: purseCovers ? '' : t('targeted.offer.not.enough.credits'),
        quantityVisible: (offer.purchaseLimit > 1),
        quantityCaption,
        getCreditsVisible: !purseCovers,
        buyEnabled: (purseCovers && quantityValid),
        onQuantityChange: (caption) => {
            const value = parseInt(caption);

            if (((value === 0) && (caption !== '')) || (value > QUANTITY_MAX) || (value > offer.purchaseLimit)) {
                setQuantityCaption(String(quantity));

                return;
            }

            setQuantityCaption(caption);
            setQuantity(value);
        },
        onClose: () => minimizeTargetedOffer(send, offer),
        onGetCredits: () => purchaseTargetedOfferCredits(send, offer),
        onBuy: () => {
            if (!quantityValid) return;

            showTargetedOfferConfirmation(offer, quantity);
        },
    };
};
