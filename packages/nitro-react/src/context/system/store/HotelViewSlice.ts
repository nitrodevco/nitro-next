/**
 * Reception state: the background art, and what the server told the reception's widgets and
 * generic-widget elements. Retained while a room is open, like the Flash window.
 */
import {
    BonusRareInfoMessageType,
    CatalogPageWithEarliestExpiryMessageType,
    CommunityGoalProgressMessageType,
    ConcurrentUsersGoalProgressMessageType,
    ICommunityGoalHallOfFameData,
    IsUserPartOfCompetitionMessageType,
    LimitedOfferAppearingNextMessageType,
    PromoArticleData,
    QuestDailyMessageType,
} from '@nitrodevco/nitro-packets';
import { StateCreator } from 'zustand';

export interface HotelViewBackground {
    uri: string;
    visible: boolean;
}

export type HotelViewBackgrounds = Record<string, HotelViewBackground>;

/** A seconds-until answer and when it arrived (`performance.now()`), so a countdown can run on from it. */
export interface HotelViewSecondsUntil {
    seconds: number;
    receivedAt: number;
}

/** A countdown packet's data, with when it arrived (`performance.now()`) so the countdown runs on from it. */
export type HotelViewTimed<T> = T & { receivedAt: number };

export interface HotelViewSlice {
    hotelViewBackgrounds: HotelViewBackgrounds;
    /**
     * The code the background schedule (`landing.view.bgtiming`) last answered, `undefined` until
     * then. It picks the moving objects' variables.
     */
    hotelViewBackgroundCode: string | undefined;
    /** The last timing code per scheduling string. A container slot shows the widget its code names. */
    hotelViewTimingCodes: Record<string, string>;
    hotelViewSecondsUntil: Record<string, HotelViewSecondsUntil>;
    hotelViewBonusRare: BonusRareInfoMessageType | undefined;
    hotelViewCommunityGoal: CommunityGoalProgressMessageType | undefined;
    /** When the community goal's progress last arrived (`performance.now()`), so its countdown runs on from it. */
    hotelViewCommunityGoalReceivedAt: number;
    hotelViewPromoArticles: PromoArticleData[];
    /** The current promo article, kept between visits to the reception. */
    hotelViewPromoArticleIndex: number;
    /** The server acknowledged the vote, so the vote buttons stay hidden. */
    hotelViewCommunityVoted: boolean;
    hotelViewExpiringPage: HotelViewTimed<CatalogPageWithEarliestExpiryMessageType> | undefined;
    hotelViewNextLimited: HotelViewTimed<LimitedOfferAppearingNextMessageType> | undefined;
    /** By request code. A fulfilled request's button is hidden. */
    hotelViewBadgeRequestsFulfilled: Record<string, boolean>;
    /**
     * The last competition entry answer. Every `submitcompetitionroom` element takes it, whatever
     * goal it asked about.
     */
    hotelViewCompetitionEntry: IsUserPartOfCompetitionMessageType | undefined;
    /** Counts `CATALOG_INVISIBLE_PAGE_VISITED`. Each one reactivates a visible reception. */
    hotelViewReactivations: number;
    hotelViewDailyQuest: QuestDailyMessageType | undefined;
    /** What the `concurrentusers*` elements draw. */
    hotelViewConcurrentUsers: ConcurrentUsersGoalProgressMessageType | undefined;
    hotelViewHallOfFame: ICommunityGoalHallOfFameData | undefined;
    setHotelViewBackgrounds: (backgrounds: HotelViewBackgrounds) => void;
    setHotelViewTimingCode: (schedulingStr: string, code: string) => void;
    setHotelViewSecondsUntil: (timeStr: string, value: HotelViewSecondsUntil) => void;
    setHotelViewBonusRare: (info: BonusRareInfoMessageType) => void;
    setHotelViewCommunityGoal: (goal: CommunityGoalProgressMessageType) => void;
    setHotelViewPromoArticles: (articles: PromoArticleData[]) => void;
    setHotelViewPromoArticleIndex: (index: number) => void;
    setHotelViewBackgroundCode: (code: string) => void;
    setHotelViewCommunityVoted: (voted: boolean) => void;
    setHotelViewExpiringPage: (page: HotelViewTimed<CatalogPageWithEarliestExpiryMessageType>) => void;
    setHotelViewNextLimited: (offer: HotelViewTimed<LimitedOfferAppearingNextMessageType>) => void;
    setHotelViewDailyQuest: (dailyQuest: QuestDailyMessageType) => void;
    setHotelViewConcurrentUsers: (progress: ConcurrentUsersGoalProgressMessageType) => void;
    setHotelViewHallOfFame: (hallOfFame: ICommunityGoalHallOfFameData) => void;
    setHotelViewBadgeRequestFulfilled: (requestCode: string, fulfilled: boolean) => void;
    setHotelViewCompetitionEntry: (entry: IsUserPartOfCompetitionMessageType) => void;
    reactivateHotelView: () => void;
}

/** A promo article's `linkType`. With no link the button is hidden. */
export const PROMO_ARTICLE_LINK_WEB = 0;
export const PROMO_ARTICLE_LINK_CLIENT = 1;
export const PROMO_ARTICLE_LINK_NONE = 2;

/** The button shows unless the article has no link, or a web link with no page. */
export const promoArticleHasLink = (article: PromoArticleData) => !((article.linkType === PROMO_ARTICLE_LINK_NONE) || ((article.linkType === PROMO_ARTICLE_LINK_WEB) && (article.linkContent === '')));

/** A config value as a string, with its `${key}` placeholders filled. */
export const hotelViewProperty = (config: Record<string, unknown>, key: string, fallback = ''): string => {
    const property = (name: string): string | undefined => {
        const value = config[name];

        return (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') ? String(value) : undefined;
    };
    let value = property(key) ?? fallback;

    for (let pass = 0; pass < 10; pass++) {
        const next = value.replace(/\$\{([^}]+)\}/g, (match, name: string) => property(name) ?? match);

        if (next === value) break;

        value = next;
    }

    return value;
};

/** The initial art of the `landing_view_default_dynamic_layout_xml` layout. */
export const initialHotelViewBackgrounds = (config: Record<string, unknown>): HotelViewBackgrounds => ({
    background_gradient_top: { uri: '', visible: true },
    background_gradient: { uri: '', visible: true },
    background_right: { uri: '', visible: true },
    background_horizon: { uri: '', visible: true },
    background_hotel_top: { uri: hotelViewProperty(config, 'image.library.url') + 'reception/reception_backdrop_hotel_top_stretch.png', visible: true },
    background_left: { uri: '', visible: true },
});

/** An absent or empty URI keeps the last asset. */
export const applyHotelViewTiming = (previous: HotelViewBackgrounds, config: Record<string, unknown>, code: string): HotelViewBackgrounds => {
    const prefix = `landing.view.${code ? `${code}.` : ''}`;

    return Object.fromEntries(Object.entries(previous).map(([ name, background ]) => {
        const visible = hotelViewProperty(config, `${prefix}${name}.visible`) !== 'false';
        const uri = visible ? hotelViewProperty(config, `${prefix}${name}.uri`) : '';

        return [ name, { visible, uri: uri || background.uri } ];
    }));
};

export const createHotelViewSlice: StateCreator<HotelViewSlice, [], [], HotelViewSlice> = set => ({
    hotelViewBackgrounds: {},
    hotelViewBackgroundCode: undefined,
    hotelViewTimingCodes: {},
    hotelViewSecondsUntil: {},
    hotelViewBonusRare: undefined,
    hotelViewCommunityGoal: undefined,
    hotelViewCommunityGoalReceivedAt: 0,
    hotelViewPromoArticles: [],
    hotelViewPromoArticleIndex: 0,
    hotelViewCommunityVoted: false,
    hotelViewExpiringPage: undefined,
    hotelViewNextLimited: undefined,
    hotelViewBadgeRequestsFulfilled: {},
    hotelViewCompetitionEntry: undefined,
    hotelViewReactivations: 0,
    hotelViewDailyQuest: undefined,
    hotelViewConcurrentUsers: undefined,
    hotelViewHallOfFame: undefined,
    setHotelViewBackgrounds: hotelViewBackgrounds => set({ hotelViewBackgrounds }),
    setHotelViewTimingCode: (schedulingStr, code) => set(state => ({ hotelViewTimingCodes: { ...state.hotelViewTimingCodes, [schedulingStr]: code } })),
    setHotelViewSecondsUntil: (timeStr, value) => set(state => ({ hotelViewSecondsUntil: { ...state.hotelViewSecondsUntil, [timeStr]: value } })),
    setHotelViewBonusRare: hotelViewBonusRare => set({ hotelViewBonusRare }),
    setHotelViewCommunityGoal: hotelViewCommunityGoal => set({ hotelViewCommunityGoal, hotelViewCommunityGoalReceivedAt: performance.now() }),
    setHotelViewPromoArticles: hotelViewPromoArticles => set({ hotelViewPromoArticles }),
    setHotelViewPromoArticleIndex: hotelViewPromoArticleIndex => set({ hotelViewPromoArticleIndex }),
    setHotelViewBackgroundCode: hotelViewBackgroundCode => set({ hotelViewBackgroundCode }),
    setHotelViewCommunityVoted: hotelViewCommunityVoted => set({ hotelViewCommunityVoted }),
    setHotelViewExpiringPage: hotelViewExpiringPage => set({ hotelViewExpiringPage }),
    setHotelViewNextLimited: hotelViewNextLimited => set({ hotelViewNextLimited }),
    setHotelViewDailyQuest: hotelViewDailyQuest => set({ hotelViewDailyQuest }),
    setHotelViewConcurrentUsers: hotelViewConcurrentUsers => set({ hotelViewConcurrentUsers }),
    setHotelViewHallOfFame: hotelViewHallOfFame => set({ hotelViewHallOfFame }),
    setHotelViewBadgeRequestFulfilled: (requestCode, fulfilled) => set(state => ({ hotelViewBadgeRequestsFulfilled: { ...state.hotelViewBadgeRequestsFulfilled, [requestCode]: fulfilled } })),
    setHotelViewCompetitionEntry: hotelViewCompetitionEntry => set({ hotelViewCompetitionEntry }),
    reactivateHotelView: () => set(state => ({ hotelViewReactivations: state.hotelViewReactivations + 1 })),
});
