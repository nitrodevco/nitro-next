/**
 * The purse's start-up requests: the credits, the NFT credits (emeralds), the silver, the club
 * subscription (Turbo sends the account's preferences with its answer) and, last, the badge point
 * limits.
 *
 * While the subscription has minutes left it is asked for again every minute, so the purse counts
 * down and notices the end.
 */
import { GetBadgePointLimitsComposer, GetCreditsInfoComposer, GetNftCreditsComposer, GetSilverComposer, ScrGetUserInfoComposer } from '@nitrodevco/nitro-packets';
import { useEffect } from 'react';

import { useWebSocketContext } from '#base/context/communication';
import { useUserStore } from '#base/context/user';

export const PurseComponent = () => {
    const { send } = useWebSocketContext();
    const minutesUntilExpiration = useUserStore(x => x.clubSubscription.minutesUntilExpiration);
    const isCountingDown = (minutesUntilExpiration > 0) && (minutesUntilExpiration < 86400000);

    useEffect(() => {
        send(new GetCreditsInfoComposer({}));
        send(new GetNftCreditsComposer({}));
        send(new GetSilverComposer({}));
        send(new ScrGetUserInfoComposer({ productName: 'habbo_club' }));
        send(new GetBadgePointLimitsComposer({}));
    }, []);

    useEffect(() => {
        if (!isCountingDown) return;

        const timer = setInterval(() => send(new ScrGetUserInfoComposer({ productName: 'habbo_club' })), 60000);

        return () => clearInterval(timer);
    }, [ isCountingDown ]);

    return null;
};
