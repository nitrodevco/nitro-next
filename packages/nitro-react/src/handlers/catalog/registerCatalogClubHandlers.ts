/**
 * Habbo Club's packets: subscription, club offers, club gifts, kickback and badges. Registered from
 * the catalogue window with its store (`CatalogComponent`), which lives as long as the client does.
 *
 * The subscription answer writes `userStore`'s `clubSubscription`, and on response type 2 (the
 * answer to a club purchase) rebuilds the catalogue and reopens the remembered page, if any (see
 * `CatalogClubSlice`).
 */
import { CatalogTypeEnum, IPurchasableOffer } from '@nitrodevco/nitro-api';
import { BadgesEventMessage, ClubGiftInfoEventMessage, HabboClubExtendOfferMessage, HabboClubOffersMessage, ScrSendKickbackInfoMessage, ScrSendUserInfoMessage } from '@nitrodevco/nitro-packets';
import { StoreApi } from 'zustand';

import { showClubExtendOffer } from '#base/commands';
import { CatalogStore, CLUB_BUY_OFFER_SOURCES } from '#base/context/catalog';
import { WebSocketConnection } from '#base/context/communication';
import { systemStore } from '#base/context/system';
import { userStore } from '#base/context/user';
import { processCatalogOffer, resolveClubBadgeId, toClubBuyOffers } from '#base/utils';

import { createFragmentBuffer } from '../fragmentBuffer';
import { on, subscribeAll } from '../packetSubscriptions';

/** The subscription response types that are acted on. */
const SUBSCRIPTION_RESPONSE_PURCHASE = 2;
const SUBSCRIPTION_RESPONSE_EXPIRING = 3;

export const registerCatalogClubHandlers = (store: StoreApi<CatalogStore>, { send, subscribe }: WebSocketConnection) => {
    const { setClubOffers, setClubGiftInfo, setClubCenterGiftsAvailable, setClubKickbackData, setClubBadgeId, setVipPurchasePageName, resetCatalog } = store.getState();
    const { setClubSubscription } = userStore.getState();

    // The badge fragments of the answer being assembled.
    const badgeFragments = createFragmentBuffer<string[]>(received => received.flat());

    return subscribeAll(subscribe, [
        on(ScrSendUserInfoMessage, (data) => {
            setClubSubscription({
                clubDays: Math.max(0, data.daysToPeriodEnd),
                clubPeriods: Math.max(0, data.periodsSubscribedAhead),
                isVip: data.isVIP,
                pastClubDays: data.pastClubDays,
                pastVipDays: data.pastVipDays,
                isExpiring: (data.responseType === SUBSCRIPTION_RESPONSE_EXPIRING),
                minutesUntilExpiration: data.minutesUntilExpiration,
                minutesSinceLastModified: data.minutesSinceLastModified,
            });

            if (data.responseType !== SUBSCRIPTION_RESPONSE_PURCHASE) return;

            const { hideWindow, showWindow } = systemStore.getState();
            const pageName = store.getState().vipPurchasePageName;

            resetCatalog();
            hideWindow('catalog');

            if (pageName !== undefined) {
                showWindow('catalog', { pageName });
                setVipPurchasePageName(undefined);
            }
        }),

        /** Only the buy pages' sources reach the club buy controller. */
        on(HabboClubOffersMessage, (data) => {
            if (!CLUB_BUY_OFFER_SOURCES.includes(data.source)) return;

            setClubOffers(toClubBuyOffers(data.offers));
        }),

        on(HabboClubExtendOfferMessage, data => showClubExtendOffer(send, store, data.offer)),

        /** The club gifts, built as page offers, for the gift controller and for the club centre. */
        on(ClubGiftInfoEventMessage, (data) => {
            const lookup = systemStore.getState();
            const offers: IPurchasableOffer[] = [];

            for (const offer of data.offers) {
                const giftOffer = processCatalogOffer(offer, CatalogTypeEnum.Normal, lookup);

                if (giftOffer) offers.push(giftOffer);
            }

            setClubGiftInfo({ daysUntilNextGift: data.daysUntilNextGift, giftsAvailable: data.giftsAvailable, offers, giftData: data.giftData });
            setClubCenterGiftsAvailable(data.giftsAvailable);
        }),

        /** The data, the update over, and when it landed. */
        on(ScrSendKickbackInfoMessage, data => setClubKickbackData(data.data, performance.now())),

        /**
         * The fragments are collected until every one has arrived, then the club badge is resolved
         * from all the badge codes.
         */
        on(BadgesEventMessage, (data) => {
            const codes = [ ...data.fragment.values() ];

            // A list in one fragment drops any half-collected one.
            if (data.totalFragments === 1) badgeFragments.reset();

            const allCodes = badgeFragments.add(codes, data.totalFragments, data.fragmentNo);

            if (allCodes) setClubBadgeId(resolveClubBadgeId(allCodes));
        }),
    ]);
};
