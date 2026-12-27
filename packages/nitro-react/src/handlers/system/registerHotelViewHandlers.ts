/**
 * The reception's packets (`HabboLandingView`). Each activation refreshes every widget, which asks
 * the server for what it shows. Answers are filtered on what was asked (the scheduling or time
 * string).
 *
 * The listeners survive entering a room, as do the Flash layout and its current art.
 */
import {
    BonusRareInfoMessage,
    CatalogPageWithEarliestExpiryMessage,
    CommunityGoalHallOfFameMessage,
    CommunityGoalProgressMessage,
    CommunityVoteReceivedMessage,
    ConcurrentUsersGoalProgressMessage,
    CurrentTimingCodeMessage,
    GetBonusRareInfoComposer,
    GetCatalogPageWithEarliestExpiryComposer,
    GetCommunityGoalHallOfFameComposer,
    GetCommunityGoalProgressComposer,
    GetConcurrentUsersGoalProgressComposer,
    GetCurrentTimingCodeComposer,
    GetDailyQuestComposer,
    GetIsBadgeRequestFulfilledComposer,
    GetIsUserPartOfCompetitionComposer,
    GetLimitedOfferAppearingNextComposer,
    GetPromoArticlesComposer,
    GetSecondsUntilComposer,
    IsBadgeRequestFulfilledEventMessage,
    IsUserPartOfCompetitionMessage,
    LimitedOfferAppearingNextMessage,
    PromoArticlesMessage,
    QuestDailyMessage,
    SecondsUntilMessage,
    WiredRewardResultMessage,
} from '@nitrodevco/nitro-packets';

import { WebSocketConnection } from '#base/context/communication';
import {
    applyHotelViewTiming,
    BOTTOM_SLOT_LANDING_VIEW_WIDGETS,
    CONCURRENT_USERS_UPDATE_INTERVAL_MS,
    configBoolean,
    hallOfFameSchedule,
    HOTEL_VIEW_BOTTOM_SLOT,
    hotelViewBadgeRequestCode,
    hotelViewCodeWidget,
    hotelViewCommunityGoalScorePollMillis,
    hotelViewCompetitionGoalCode,
    hotelViewGenericConf,
    HotelViewGenericElement,
    hotelViewProperty,
    hotelViewSlotSchedule,
    hotelViewSlotWidget,
    hotelViewTimerTimeStr,
    initialHotelViewBackgrounds,
    isConcurrentUsersGoalReached,
    LANDING_VIEW_DYNAMIC_SLOTS,
    LANDING_VIEW_ELEMENT_COMMUNITYGOALSCORE,
    LANDING_VIEW_ELEMENT_COMMUNITYGOALTIMER,
    LANDING_VIEW_ELEMENT_CONCURRENTUSERSINFO,
    LANDING_VIEW_ELEMENT_CUSTOMTIMER,
    LANDING_VIEW_ELEMENT_DAILYQUEST,
    LANDING_VIEW_ELEMENT_REQUESTBADGEBUTTONS,
    LANDING_VIEW_ELEMENT_SUBMITCOMPETITIONROOM,
    LandingViewWidgetType,
    parseHotelViewGenericConf,
    systemStore,
} from '#base/context/system';

import { on, subscribeAll } from '../packetSubscriptions';

/** At most one request in this long, in milliseconds. */
const PROMO_ARTICLES_REQUEST_INTERVAL_MS = 600000;

/** At most one request in this long, in milliseconds. */
const COUNTDOWN_REQUEST_INTERVAL_MS = 30000;

export const registerHotelViewHandlers = ({ send, subscribe }: WebSocketConnection) => {
    const {
        setHotelViewBackgroundCode,
        setHotelViewBackgrounds,
        setHotelViewBonusRare,
        setHotelViewCommunityGoal,
        setHotelViewCommunityVoted,
        setHotelViewExpiringPage,
        setHotelViewNextLimited,
        setHotelViewPromoArticles,
        setHotelViewSecondsUntil,
        setHotelViewTimingCode,
        setHotelViewBadgeRequestFulfilled,
        setHotelViewCompetitionEntry,
        setHotelViewDailyQuest,
        setHotelViewConcurrentUsers,
        setHotelViewHallOfFame,
    } = systemStore.getState();
    /** Whether a hall of fame widget was built; only then is its schedule's timing code listened for. */
    let hallOfFameInitialized = false;
    /**
     * The concurrent users elements' update timers, by element. `null` once a progress has reached
     * the goal, which stops the timer for good.
     */
    const concurrentUsersPolls = new Map<string, ReturnType<typeof setInterval> | null>();
    let schedulingStr: string | undefined;
    let communityGoalPending = false;
    let nextLimitedTimer: ReturnType<typeof setTimeout> | undefined;
    const promoArticlesRequestedAt = new Map<string, number>();
    const countdownRequestedAt = new Map<string, number>();

    /** Whether the last request under the key is old enough, marking it as sent now if so. */
    const countdownDue = (key: string) => {
        const now = Date.now();
        const last = countdownRequestedAt.get(key);

        if ((last !== undefined) && ((now - last) <= COUNTDOWN_REQUEST_INTERVAL_MS)) return false;

        countdownRequestedAt.set(key, now);

        return true;
    };

    const requestNextLimited = () => {
        if (configBoolean('next.limited.rare.countdown.widget.disabled')) return;

        send(new GetLimitedOfferAppearingNextComposer({}));
    };
    const initializedWidgets = new Set<string>();
    /** The request codes of the badge request buttons built so far; each asks again on a wired reward. */
    const badgeRequestCodes = new Set<string>();
    /** The running `communitygoalscore` poll timers, by element. */
    const communityGoalScorePolls = new Map<string, ReturnType<typeof setInterval>>();

    const refreshElement = (element: HotelViewGenericElement, key: string) => {
        if (element.type === LANDING_VIEW_ELEMENT_CUSTOMTIMER) {
            send(new GetSecondsUntilComposer({ timeStr: hotelViewTimerTimeStr(element) }));
        } else if (LANDING_VIEW_ELEMENT_REQUESTBADGEBUTTONS.has(element.type)) {
            const requestCode = hotelViewBadgeRequestCode(element);

            badgeRequestCodes.add(requestCode);
            send(new GetIsBadgeRequestFulfilledComposer({ requestCode }));
        } else if (element.type === LANDING_VIEW_ELEMENT_SUBMITCOMPETITIONROOM) {
            send(new GetIsUserPartOfCompetitionComposer({ goalCode: hotelViewCompetitionGoalCode(element) }));
        } else if (element.type === LANDING_VIEW_ELEMENT_DAILYQUEST) {
            send(new GetDailyQuestComposer({ easy: true, index: 0 }));
        } else if (element.type === LANDING_VIEW_ELEMENT_CONCURRENTUSERSINFO) {
            send(new GetConcurrentUsersGoalProgressComposer({}));

            // Asked again every five seconds while the reception shows.
            if (!concurrentUsersPolls.has(key)) {
                concurrentUsersPolls.set(key, setInterval(() => {
                    if (systemStore.getState().landingViewVisible) send(new GetConcurrentUsersGoalProgressComposer({}));
                }, CONCURRENT_USERS_UPDATE_INTERVAL_MS));
            }
        } else if (element.type === LANDING_VIEW_ELEMENT_COMMUNITYGOALTIMER) {
            send(new GetCommunityGoalProgressComposer({}));
        } else if (element.type === LANDING_VIEW_ELEMENT_COMMUNITYGOALSCORE) {
            const pollMillis = hotelViewCommunityGoalScorePollMillis(element);

            send(new GetCommunityGoalProgressComposer({}));

            // A period of 0 or less is not polled.
            if (!communityGoalScorePolls.has(key) && (pollMillis > 0)) communityGoalScorePolls.set(key, setInterval(() => send(new GetCommunityGoalProgressComposer({})), pollMillis));
        }
    };

    const refreshWidget = (type: string, slot: number, code: string | null) => {
        const { config } = systemStore.getState();
        const key = `${slot}:${code ?? ''}:${type}`;
        const firstTime = !initializedWidgets.has(key);

        initializedWidgets.add(key);

        switch (type) {
            case LandingViewWidgetType.WIDGETCONTAINER:
                send(new GetCurrentTimingCodeComposer({ slotConfig: hotelViewSlotSchedule(config, slot) }));
                return;
            case LandingViewWidgetType.GENERIC:
                parseHotelViewGenericConf(hotelViewGenericConf(config, slot, code, 'conf')).forEach((element, index) => refreshElement(element, `${key}:${index}`));
                return;
            case LandingViewWidgetType.BONUSRARE:
                if (firstTime) send(new GetBonusRareInfoComposer({}));
                send(new GetBonusRareInfoComposer({}));
                return;
            case LandingViewWidgetType.PROMOARTICLE: {
                const now = Date.now();
                const last = promoArticlesRequestedAt.get(key);

                if ((last === undefined) || ((last + PROMO_ARTICLES_REQUEST_INTERVAL_MS) < now)) {
                    send(new GetPromoArticlesComposer({}));
                    promoArticlesRequestedAt.set(key, now);
                }
                return;
            }
            case LandingViewWidgetType.EXPIRINGCATALOGPAGE:
            case LandingViewWidgetType.EXPIRINGCATALOGPAGESMALL:
                if (countdownDue(key)) send(new GetCatalogPageWithEarliestExpiryComposer({}));
                return;
            case LandingViewWidgetType.NEXTLIMITEDRARECOUNTDOWN:
                // `initialize` asks without marking the time, so the first `refresh` asks again.
                if (firstTime) requestNextLimited();
                if (countdownDue(key)) requestNextLimited();
                return;
            case LandingViewWidgetType.COMMUNITYGOAL:
            case LandingViewWidgetType.COMMUNITYGOALVS:
            case LandingViewWidgetType.COMMUNITYGOALVSVOTE:
                if (!communityGoalPending) {
                    send(new GetCommunityGoalProgressComposer({}));
                    communityGoalPending = true;
                }
                return;
            case LandingViewWidgetType.DAILYQUEST:
                send(new GetDailyQuestComposer({ easy: true, index: 0 }));
                return;
            case LandingViewWidgetType.ACHIEVEMENTCOMPETITIONHALLOFFAME:
                // The timing code of the bottom slot's schedule, whichever slot it is in.
                hallOfFameInitialized = true;
                send(new GetCurrentTimingCodeComposer({ slotConfig: hallOfFameSchedule(config) }));
                return;
            case LandingViewWidgetType.HABBOWAYPROMO:
                // Asked on every refresh, with no pending check of its own.
                send(new GetCommunityGoalProgressComposer({}));
                return;
        }
    };

    const activate = () => {
        const { config } = systemStore.getState();

        if (schedulingStr === undefined) {
            schedulingStr = hotelViewProperty(config, 'landing.view.bgtiming');
            setHotelViewBackgrounds(initialHotelViewBackgrounds(config));
        }

        for (const slot of LANDING_VIEW_DYNAMIC_SLOTS) refreshWidget(hotelViewSlotWidget(config, slot), slot, null);

        // A fixed widget named for the bottom slot is refreshed with the rest.
        const bottom = hotelViewSlotWidget(config, HOTEL_VIEW_BOTTOM_SLOT);

        if (BOTTOM_SLOT_LANDING_VIEW_WIDGETS.has(bottom)) refreshWidget(bottom, HOTEL_VIEW_BOTTOM_SLOT, null);

        send(new GetCurrentTimingCodeComposer({ slotConfig: schedulingStr }));
    };

    const unsubscribePackets = subscribeAll(subscribe, [
        on(CurrentTimingCodeMessage, (data) => {
            const { config, hotelViewBackgrounds } = systemStore.getState();

            if ((schedulingStr !== undefined) && (data.schedulingStr === schedulingStr)) {
                setHotelViewBackgrounds(applyHotelViewTiming(hotelViewBackgrounds, config, data.code));
                setHotelViewBackgroundCode(data.code);
            }

            for (const slot of LANDING_VIEW_DYNAMIC_SLOTS) {
                if (hotelViewSlotWidget(config, slot) !== LandingViewWidgetType.WIDGETCONTAINER) continue;
                if (hotelViewSlotSchedule(config, slot) !== data.schedulingStr) continue;

                setHotelViewTimingCode(data.schedulingStr, data.code);

                if (data.code !== '') refreshWidget(hotelViewCodeWidget(config, data.code), slot, data.code);
            }

            if (hallOfFameInitialized && (data.schedulingStr === hallOfFameSchedule(config)) && (data.code !== '')) {
                setHotelViewTimingCode(data.schedulingStr, data.code);
                send(new GetCommunityGoalHallOfFameComposer({ code: data.code }));
            }
        }),
        on(QuestDailyMessage, data => setHotelViewDailyQuest(data)),
        on(ConcurrentUsersGoalProgressMessage, (data) => {
            setHotelViewConcurrentUsers(data);

            // A reached goal stops every element's timer.
            if (!isConcurrentUsersGoalReached(data.state)) return;

            for (const [ key, poll ] of concurrentUsersPolls) {
                clearInterval(poll ?? undefined);
                concurrentUsersPolls.set(key, null);
            }
        }),
        on(CommunityGoalHallOfFameMessage, data => setHotelViewHallOfFame(data.data)),
        on(SecondsUntilMessage, data => setHotelViewSecondsUntil(data.timeStr, { seconds: data.secondsUntil, receivedAt: performance.now() })),
        on(BonusRareInfoMessage, data => setHotelViewBonusRare(data)),
        on(PromoArticlesMessage, data => setHotelViewPromoArticles(data.articles.slice(0, 10))),
        on(CommunityGoalProgressMessage, (data) => {
            communityGoalPending = false;
            setHotelViewCommunityGoal(data);
        }),
        on(CommunityVoteReceivedMessage, (data) => {
            if (data.acknowledged) setHotelViewCommunityVoted(true);
        }),
        on(IsBadgeRequestFulfilledEventMessage, data => setHotelViewBadgeRequestFulfilled(data.requestCode, data.fulfilled)),
        on(WiredRewardResultMessage, () => {
            for (const requestCode of badgeRequestCodes) send(new GetIsBadgeRequestFulfilledComposer({ requestCode }));
        }),
        on(IsUserPartOfCompetitionMessage, data => setHotelViewCompetitionEntry(data)),
        on(CatalogPageWithEarliestExpiryMessage, data => setHotelViewExpiringPage({ ...data, receivedAt: performance.now() })),
        on(LimitedOfferAppearingNextMessage, (data) => {
            setHotelViewNextLimited({ ...data, receivedAt: performance.now() });

            // Asked again a second after the countdown runs out.
            if (nextLimitedTimer !== undefined) clearTimeout(nextLimitedTimer);

            nextLimitedTimer = (data.appearsInSeconds > 0) ? setTimeout(requestNextLimited, (data.appearsInSeconds + 1) * 1000) : undefined;
        }),
    ]);
    const unsubscribeStore = systemStore.subscribe((state, previous) => {
        if (state.landingViewVisible && !previous.landingViewVisible) activate();
        // An expired catalogue link activates the reception again, only once it has been initialized
        // and while it shows.
        else if ((state.hotelViewReactivations !== previous.hotelViewReactivations) && state.landingViewVisible && (schedulingStr !== undefined)) activate();
    });

    if (systemStore.getState().landingViewVisible) activate();

    return () => {
        unsubscribePackets();
        unsubscribeStore();
        if (nextLimitedTimer !== undefined) clearTimeout(nextLimitedTimer);
        for (const poll of communityGoalScorePolls.values()) clearInterval(poll);
        for (const poll of concurrentUsersPolls.values()) clearInterval(poll ?? undefined);
        setHotelViewBackgrounds({});
    };
};
