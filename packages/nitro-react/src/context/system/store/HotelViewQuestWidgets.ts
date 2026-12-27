/**
 * The reception's daily quest, concurrent users goal and community goal competition
 * (`DailyQuestWidget`, `ConcurrentUsersInfoElementHandler`, `CommunityGoalHallOfFameWidget`): what
 * they read from element arguments and hotel variables, and the numbers worked out from them. Pure
 * functions, shared by the reception's packet handler and its views.
 */
import type { IQuestMessageData } from '@nitrodevco/nitro-packets';

import { hotelViewProperty } from './HotelViewSlice';
import type { HotelViewGenericElement } from './HotelViewWidgets';

/** `dailyquest,<unused>,<floating>,<x>,<y>,<campaign>,<chain>`. */
export const LANDING_VIEW_ELEMENT_DAILYQUEST = 'dailyquest';

/** `concurrentusersinfo,<localizationKey>[,<badgeName>]`. */
export const LANDING_VIEW_ELEMENT_CONCURRENTUSERSINFO = 'concurrentusersinfo';

/** `concurrentusersmeter,<uri>[,<x>,<y>]`, always floating. */
export const LANDING_VIEW_ELEMENT_CONCURRENTUSERSMETER = 'concurrentusersmeter';

/**
 * The daily quest element floats when its `<floating>` argument is `true` and the meter always does.
 * The users info has no such argument, so it goes in the column.
 */
export const isFloatingHotelViewQuestElement = (element: HotelViewGenericElement): boolean => {
    switch (element.type) {
        case LANDING_VIEW_ELEMENT_DAILYQUEST: return element.args[1] === 'true';
        case LANDING_VIEW_ELEMENT_CONCURRENTUSERSMETER: return true;
        default: return false;
    }
};

/** `${quests.<campaign>.<chain>.<name>}`. */
export const dailyQuestChainText = (quest: IQuestMessageData, name: string) => `\${quests.${quest.campaignCode}.${quest.chainCode}.${name}}`;

/** `${quests.<campaign>.<localizationCode>.name}`. */
export const dailyQuestName = (quest: IQuestMessageData) => `\${quests.${quest.campaignCode}.${quest.localizationCode}.name}`;

/** The next-quest link shows while there is more than one quest of this quest's difficulty. */
export const dailyQuestHasNext = (quest: IQuestMessageData, easyQuestCount: number, hardQuestCount: number) => (quest.easy ? easyQuestCount : hardQuestCount) > 1;

/** In these two states the goal is reached and the update timer stops. */
export const CONCURRENT_USERS_STATE_REDEEM = 2;
export const CONCURRENT_USERS_STATE_REWARDED = 3;

/** How often the progress is asked again, in milliseconds. */
export const CONCURRENT_USERS_UPDATE_INTERVAL_MS = 5000;

/** Past the goal, the texts use their `.success` keys. */
export const isConcurrentUsersGoalReached = (state: number) => (state === CONCURRENT_USERS_STATE_REDEEM) || (state === CONCURRENT_USERS_STATE_REWARDED);

/** The keys of the widget's `caption` and `bodytext` elements. */
export const concurrentUsersTextKeys = (state: number) => {
    const suffix = isConcurrentUsersGoalReached(state) ? '.success' : '';

    return { caption: `landing.view.concurrentusers.caption${suffix}`, bodytext: `landing.view.concurrentusers.bodytext${suffix}` };
};

/** The text key that also takes the `domain` parameter, besides the counts. */
export const CONCURRENT_USERS_BODYTEXT_KEY = 'landing.view.concurrentusers.bodytext';

/** The reward badge image, named by the element's `<badgeName>`. */
export const concurrentUsersBadgeAsset = (imageLibrary: string, element: HotelViewGenericElement) => `${imageLibrary}album1584/${(element.args.length > 1) ? element.args[1] : 'ConcurrentUsersReward'}.png`;

/**
 * The meter frame `reception/challenge_meter_<n>.png` under `image.library.url`: `<n>` is the share
 * of the goal reached as a whole percentage (0 for no goal), held to 20..100 and rounded down to
 * tens.
 */
export const concurrentUsersMeterAsset = (imageLibrary: string, userCount: number, userCountGoal: number) => {
    const percent = Math.floor(Math.max(20, Math.min(100, ((userCount / userCountGoal) * 100) | 0)) / 10) * 10;

    return `${imageLibrary}reception/challenge_meter_${percent}.png`;
};

/**
 * The ranks the `prize`th prize goes to. Each `rewardUserLimits` entry is how many ranks a prize
 * covers, so a prize starts one past the ranks of those before it. An entry past the list reads as
 * 0, as in Flash.
 */
export const competitionPrizeRanks = (rewardUserLimits: readonly number[], prize: number) => {
    let start = 1;
    let end = 0;

    for (let index = 0; index < prize; index++) {
        start += rewardUserLimits[prize - index - 2] ?? 0;
        end += rewardUserLimits[prize - index - 1] ?? 0;
    }

    return { start, end };
};

/** How many leaders the list draws. */
export const HALL_OF_FAME_ENTRY_COUNT = 10;

/** Defaults: the first entry's x, each entry's drop and its figure's direction. */
const HALL_OF_FAME_START_OFFSET = 150;
const HALL_OF_FAME_AVATAR_OFFSETS_Y = [ 0, 10, 5, 0, 5, 10, 0, 10, 5, 10 ];
export const HALL_OF_FAME_AVATAR_DIRECTIONS = [ 2, 4, 2, 2, 4, 2, 2, 2, 4, 2 ];

/** Every entry sits this much lower than its drop. */
export const HALL_OF_FAME_ENTRY_TOP = 70;

/** The popup's bottom edge. */
export const HALL_OF_FAME_POPUP_BOTTOM = 79;

export interface HallOfFameLayout {
    startOffset: number;
    offsetsY: readonly number[];
    /** Each entry's width; an entry past the list keeps its layout's. */
    widths: readonly number[];
}

/** The scheduling string whose timing code the hall of fame asks for. */
export const hallOfFameSchedule = (config: Record<string, unknown>) => hotelViewProperty(config, 'landing.view.dynamic.slot.6.conf');

/** The code's `avatarlist.*` variables over the defaults, each only where the variable exists. */
export const hallOfFameLayout = (config: Record<string, unknown>, code: string | undefined): HallOfFameLayout => {
    const exists = (key: string) => config[key] !== undefined;
    const array = (key: string) => hotelViewProperty(config, key).split(',').map(value => parseInt(value, 10));
    const prefix = `landing.view.${code ?? ''}.avatarlist`;

    return {
        startOffset: (code && exists(`${prefix}.startoffset`)) ? parseInt(hotelViewProperty(config, `${prefix}.startoffset`), 10) : HALL_OF_FAME_START_OFFSET,
        offsetsY: (code && exists(`${prefix}.yoffsets.array`)) ? array(`${prefix}.yoffsets.array`) : HALL_OF_FAME_AVATAR_OFFSETS_Y,
        widths: (code && exists(`${prefix}.widths.array`)) ? array(`${prefix}.widths.array`) : [],
    };
};
