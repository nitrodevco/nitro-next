/**
 * The seconds a targeted offer has left, updated once a second; at 0 the view goes. `null` for an
 * offer that does not expire, which destroys nothing.
 */
import { useEffect } from 'react';

import { destroyTargetedOfferView } from '#base/commands';
import { TargetedOffer, targetedOfferSecondsRemaining } from '#base/context/targeted-offers';

import { useSecondsClock } from '../useSecondsClock';

export const useTargetedOfferTimer = (offer: TargetedOffer): number | null => {
    const now = useSecondsClock();
    const timed = (offer.expirationTime !== 0);
    const secondsRemaining = timed ? targetedOfferSecondsRemaining(offer, now) : null;

    useEffect(() => {
        if (secondsRemaining === 0) destroyTargetedOfferView();
    }, [ secondsRemaining ]);

    return secondsRemaining;
};
