/**
 * The community goal's texts and meter (`CommunityGoalWidget` and its vs-mode subclasses), hidden
 * until the progress arrives.
 *
 * - `communitygoal`: 1.5 s after the first progress the needle sweeps up to its frame, lighting each
 *   level it passes. This plays once a session.
 * - `communitygoalvsmode`: the needle swings either way from the middle and is set at once.
 * - `communitygoalvsmodevote`: the same, with two vote buttons for a user who has not contributed.
 */
import { GetTicker } from '@nitrodevco/nitro-renderer';
import { Ticker } from 'pixi.js';
import { useEffect, useState } from 'react';

import { voteCommunityGoal } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import {
    COMMUNITY_GOAL_METER_BUILDUP_MS,
    COMMUNITY_GOAL_METER_DELAY_MS,
    COMMUNITY_GOAL_NEEDLE_BASE_FRAMES,
    communityGoalNeedleFrame,
    communityGoalVsNeedleFrame,
    hotelViewColorableBindings,
    HotelViewCommonSettings,
    hotelViewProperty,
    LandingViewWidgetType,
    useConfigBoolean,
    useConfigData,
    useSystemStore,
    useWindowActions,
} from '#base/context/system';
import { Box, LayoutImage, TemplateBindings, TemplateWindow, TemplateWindows } from '#base/theme';

import { positionAfterAndStretch } from './hotelViewTemplate';

/** The texts the hotel's widget settings colour. */
const COLORABLE = [ 'community_title', 'goal_caption', 'goal_info', 'community_total_status' ] as const;

/** Outlives the view, so the sweep plays once a session. */
const sweep = { elapsed: 0, buildup: 0 };

const GOAL_INFO_PADDING = 6;

const arrange = (windows: TemplateWindows) => positionAfterAndStretch(windows, 'community_title', 'hdr_line');

/** `goal_info` is as tall as its text, which moves the buttons under it. */
const arrangeWithProgress = (windows: TemplateWindows) => {
    arrange(windows);

    const info = windows.find('goal_info');

    if (info) info.setHeight(info.textHeight + GOAL_INFO_PADDING);
};

/** The needle's frame, and whether the levels it has reached are lit. */
interface MeterState {
    frame: number;
    lit: boolean;
}

export interface HotelViewCommunityGoalWidgetProps {
    type: string;
    settings: HotelViewCommonSettings;
}

export const HotelViewCommunityGoalWidget = ({ type, settings }: HotelViewCommunityGoalWidgetProps) => {
    const goal = useSystemStore(x => x.hotelViewCommunityGoal);
    const voted = useSystemStore(x => x.hotelViewCommunityVoted);
    const config = useConfigData();
    const { send } = useWebSocketContext();
    const { hideWindow, showWindow } = useWindowActions();
    const vsMode = type !== LandingViewWidgetType.COMMUNITYGOAL;
    const voting = type === LandingViewWidgetType.COMMUNITYGOALVSVOTE;
    // Decided once, as the reception opens; with no progress known yet the buttons show.
    const [ showVoteButtons, setShowVoteButtons ] = useState(() => !goal || (goal.personalContributionScore === 0));
    // Only the sweep is animated; after it, and for a vs-mode needle, the frame follows the progress.
    const [ sweepMeter, setSweepMeter ] = useState<MeterState | undefined>(undefined);
    const sweeping = !!goal && !vsMode && (sweep.buildup < 1);

    useEffect(() => {
        if (!goal || !sweeping) return;

        const target = communityGoalNeedleFrame(goal);

        const tick = (ticker: Ticker) => {
            sweep.elapsed += ticker.deltaMS;

            if (sweep.elapsed <= COMMUNITY_GOAL_METER_DELAY_MS) return;

            sweep.buildup = Math.min(1, sweep.buildup + (ticker.deltaMS / COMMUNITY_GOAL_METER_BUILDUP_MS));
            setSweepMeter({ frame: Math.floor(target * sweep.buildup), lit: true });

            if (sweep.buildup >= 1) GetTicker().remove(tick);
        };

        GetTicker().add(tick);

        return () => {
            GetTicker().remove(tick);
        };
    }, [ goal, sweeping ]);

    const meter: MeterState | undefined = !goal
        ? undefined
        : vsMode
            ? { frame: communityGoalVsNeedleFrame(goal), lit: false }
            : (sweeping ? sweepMeter : { frame: communityGoalNeedleFrame(goal), lit: true });

    const goalCode = goal?.goalCode ?? '';
    const imageLibrary = hotelViewProperty(config, 'image.library.url');
    const interactive = useConfigBoolean('landing.view.community.interactive');
    const campaignText = (key: string) => `\${${key}.${goalCode}}`;

    const vote = (option: number) => {
        setShowVoteButtons(false);
        voteCommunityGoal(send, option);
    };

    const bindings: TemplateBindings = {
        '': { visible: !!goal },
        community_title: { caption: campaignText('landing.view.community.headline') },
        goal_caption: { caption: campaignText('landing.view.community.caption') },
        goal_info: { caption: campaignText('landing.view.community.info') },
        community_total_status: { visible: !vsMode, caption: campaignText('landing.view.community.meter') },
        meter_level_0: { asset: `${imageLibrary}reception/meter_level_0_${goalCode}.png` },
        meter_needle: meter ? { asset: LayoutImage(`habbo-window-manager-com/landing_view_needle_meter_needle${meter.frame}.png`) } : {},
    };

    for (let level = 1; level < COMMUNITY_GOAL_NEEDLE_BASE_FRAMES.length; level++) {
        const reached = !!meter && meter.lit && (meter.frame >= COMMUNITY_GOAL_NEEDLE_BASE_FRAMES[level]);

        bindings[`meter_level_${level}`] = { visible: reached, asset: `${imageLibrary}reception/meter_level_${level}_${goalCode}.png` };
        // There is no art for the goals' icons.
        bindings[`meter_level_${level}_icon`] = { visible: reached, asset: '' };
        bindings[`meter_level_${level}_icon_locked`] = { visible: !!meter && !reached, asset: '' };
    }

    if (voting) {
        const buttonsVisible = showVoteButtons && !voted;

        bindings.community_vote_one_button = { visible: buttonsVisible, caption: campaignText('landing.view.vote_one_button.text'), onPointerTap: () => vote(1) };
        bindings.community_vote_two_button = { visible: buttonsVisible, caption: campaignText('landing.view.vote_two_button.text'), onPointerTap: () => vote(2) };
    } else {
        bindings.community_catalog_button = {
            visible: interactive,
            caption: campaignText('landing.view.community_catalog_button.text'),
            onPointerTap: () => {
                hideWindow('builders_catalog');
                showWindow('catalog', { pageName: hotelViewProperty(config, 'landing.view.community.catalog.target') });
            },
        };
    }

    return (
        <Box layout={{ flexShrink: 0 }}>
            <TemplateWindow
                id={voting ? 'habbo-friend-bar-com/community_goal_voting_xml' : 'habbo-friend-bar-com/community_goal_xml'}
                bindings={hotelViewColorableBindings(settings, COLORABLE, bindings)}
                arrange={goal ? arrangeWithProgress : arrange}
                parameters={goal ? { [`landing.view.community.meter.${goalCode}`]: { totalAmount: String(goal.communityTotalScore) } } : undefined}
            />
        </Box>
    );
};
