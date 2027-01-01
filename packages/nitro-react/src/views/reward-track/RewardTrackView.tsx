/**
 * A reward track's window (`RewardTrackView`, `reward_track_main_xml`), coloured by the track's
 * theme: a header, a page of prizes on the free and premium rows, the filtered task list and the
 * selected task's levels. A click on a prize claims it, or opens the premium confirmation for a
 * locked one.
 *
 * The bars ease to a new value only when the track's progress changes while the window is open.
 * Opening, paging, filtering and picking a task put them straight at their value.
 *
 * On a desktop too low for the layout the window is less high, and its task list and task details
 * close up (`rewardTrackLayout.ts`).
 */
import { useEffect, useRef, useState } from 'react';

import { claimRewardTrackPrize, getRewardTrackTaskIconAssetName, hideRewardTrack, openClientLink, openRewardTrackPremiumConfirmation, rewardTrackAsset } from '#base/commands';
import { AvatarImage } from '#base/components';
import { useWebSocketContext } from '#base/context/communication';
import {
    getRewardTrackClaimedPrizeCount,
    getRewardTrackCompletedTaskCount,
    getRewardTrackTaskActiveLevel,
    getRewardTrackTaskActiveLevelIndex,
    getRewardTrackTaskProgressRatio,
    isRewardTrackPrizeAvailable,
    isRewardTrackPrizeClaimable,
    isRewardTrackPrizePremiumLocked,
    isRewardTrackTaskComplete,
    RewardTrack,
    RewardTrackPrize,
    rewardTrackPrizeHasEnoughPoints,
    RewardTrackTask,
    rewardTrackTaskHasProgress,
    useRewardTrackStore,
} from '#base/context/reward-track';
import { useConfigData, useTranslation } from '#base/context/system';
import { useOwnUserFigure, useOwnUserGender } from '#base/context/user';
import { findTemplateChild, getStoredFramePosition, measureTemplateText, moveFrame, Template, TemplateBindings, TemplateItem, TemplateWindow, TemplateWindows, useTemplate, useTemplateFitHeight, useTemplateFrame, useViewportSize } from '#base/theme';
import { ProductIconView } from '#base/views/shared/ProductIconView';

import { arrangeRewardTrackDetails, arrangeRewardTrackPremiumTier, arrangeRewardTrackTaskList, arrangeRewardTrackTaskRow, isRewardTrackPremiumStacked, isRewardTrackTabCut, layoutRewardTrackDetails, layoutRewardTrackTabs, rewardTrackTabWidth } from './rewardTrackLayout';
import { buildRewardTrackPrizeLayout } from './rewardTrackPrizeLayout';
import { RewardTrackBarTarget, useRewardTrackBars } from './rewardTrackProgressBar';

const TEMPLATE = 'habbo-quest-engine-com/reward_track_main_xml';
const FRAME_ID = 'reward_track';
/** The window fits itself to the desktop, this far from its top and bottom, down to this height. */
const MIN_HEIGHT = 536;
const DESKTOP_MARGIN = 8;
/** `task_hint_border`'s `y`, which follows the window's bottom. */
const TASK_HINT_Y = 331;

/** The widths are those of `prize_content` and `prize_template`. */
const MIN_PRIZE_SPACING = 15;
const PRIZE_CONTENT_WIDTH = 598;
const PRIZE_WIDTH = 80;
const POINT_INDICATOR_WIDTH = 80;
/** The main bar's width (`track/loading_bar`), and how far its end shape runs past the fill. */
const MAIN_BAR_WIDTH = 602;
const MAIN_BAR_SHAPE_OVERHANG = 4;
/** The task rows' and the levels' bars. */
const TASK_BAR_WIDTH = 200;
const LEVEL_BAR_WIDTH = 260;
/** `level_template`'s, for scrolling the active level into view. */
const LEVEL_HEIGHT = 44;
/** The product rises this much when its amount shows. */
const QUANTITY_ICON_RISE = 3;
const NOT_ENOUGH_POINTS_BLEND = 0.75;
/** The filter tab's caption colour, selected and not. */
const TAB_TEXT_SELECTED = 0xffffffff;
const TAB_TEXT_NOT_SELECTED = 4282664004;

const FILTER_ALL = 0;
const FILTER_IN_PROGRESS = 1;
const FILTER_COMPLETED = 2;
const FILTER_KEYS = [ 'reward_track.tasks.tab.all_tasks', 'reward_track.tasks.tab.in_progress', 'reward_track.tasks.tab.completed' ];
/** The task list header's width and `tab_selection`'s `spacing`. */
const TASK_LIST_HEADER_WIDTH = 444;
const TAB_SPACING = 7;
/** `premium_labels`' texts, and its `spacing`. */
const PREMIUM_LABEL_KEYS = [ 'reward_track.rewards.premium', 'reward_track.rewards.premium.info' ];
const PREMIUM_LABELS_SPACING = -3;

/** Dark, medium, light and active, by theme; blue for any other. */
const THEMES: Record<string, { dark: number; medium: number; light: number; active: number }> = {
    blue: { dark: 3503801, medium: 13624057, light: 14543865, active: 12441327 },
    orange: { dark: 13203736, medium: 16768946, light: 16773078, active: 16764817 },
    forest_green: { dark: 4164165, medium: 13494987, light: 14808031, active: 12115894 },
    red: { dark: 12077899, medium: 15846604, light: 16309725, active: 15186104 },
    cyan: { dark: 2072243, medium: 13103093, light: 14481403, active: 11921905 },
};

/** The colour of each `RECOLORABLE_*` tag, by theme: light before medium before dark. */
const THEME_TAG_COLORS: Record<string, Readonly<Record<string, number>>> = Object.fromEntries(Object.entries(THEMES).map(([ key, theme ]) => [ key, {
    RECOLORABLE_LIGHT: theme.light,
    RECOLORABLE_MEDIUM: theme.medium,
    RECOLORABLE_DARK: theme.dark,
} ]));

/** Leaves the layout's own border colour on a task or level row. */
const TASK_BORDER_COLOR = undefined;

const matchesFilter = (task: RewardTrackTask, filter: number) => {
    if (filter === FILTER_IN_PROGRESS) return rewardTrackTaskHasProgress(task) && !isRewardTrackTaskComplete(task);
    if (filter === FILTER_COMPLETED) return isRewardTrackTaskComplete(task);

    return true;
};

/** A task row's bar shows its active level's progress. */
const taskBar = (task: RewardTrackTask): RewardTrackBarTarget => ({
    key: `task:${task.id}`,
    width: TASK_BAR_WIDTH,
    colored: true,
    ratio: getRewardTrackTaskProgressRatio(task, getRewardTrackTaskActiveLevel(task)),
    levelIndex: getRewardTrackTaskActiveLevelIndex(task),
});

const levelBar = (task: RewardTrackTask, index: number): RewardTrackBarTarget => ({
    key: `level:${task.id}:${index}`,
    width: LEVEL_BAR_WIDTH,
    colored: true,
    ratio: getRewardTrackTaskProgressRatio(task, task.levels[index]),
    levelIndex: -1,
});

/** The filter captions' widths, as their tabs draw them. */
const measureTabCaptions = (template: Template | undefined, captions: readonly string[]): number[] => {
    const text = template && findTemplateChild(template.elements, 'button_text');

    return captions.map(caption => (text && measureTemplateText(text, caption, undefined)?.textWidth) ?? 0);
};

/** The premium tier's labels' height, each wrapped in its own width. */
const measurePremiumLabels = (template: Template | undefined, captions: readonly string[]): number => {
    const labels = (template && findTemplateChild(template.elements, 'premium_labels')?.children) ?? [];

    return labels.reduce((height, label, index) => height + Math.floor(measureTemplateText(label, captions[index] ?? '', label.width)?.height ?? label.height), (labels.length - 1) * PREMIUM_LABELS_SPACING);
};

export const RewardTrackView = () => {
    const shownTrackId = useRewardTrackStore(x => x.shownTrackId);
    const track = useRewardTrackStore(x => x.tracks.find(entry => entry.id === x.shownTrackId));
    const generation = useRewardTrackStore(x => x.generation);

    if (!shownTrackId || !track) return null;

    return (
        <RewardTrackWindow
            key={`${generation}:${track.id}`}
            track={track}
        />
    );
};

const RewardTrackWindow = ({ track }: { track: RewardTrack }) => {
    const t = useTranslation();
    // The hint links the hotel configures (`getProperty`), read when they come in.
    const config = useConfigData();
    const { send } = useWebSocketContext();
    const figure = useOwnUserFigure();
    const gender = useOwnUserGender();
    const placeRef = useRef<{ x: number; y: number } | undefined>(undefined);
    const frame = useTemplateFrame({
        id: FRAME_ID,
        centered: true,
        resizeDirection: 'none',
        onClose: hideRewardTrack,
        onPositionChange: (place) => {
            placeRef.current = place;
        },
    });
    const template = useTemplate(TEMPLATE);
    const desktop = useViewportSize();
    const height = useTemplateFitHeight(template, MIN_HEIGHT, DESKTOP_MARGIN);
    const width = template?.width ?? 0;
    const lowered = (template && (height !== undefined)) ? (template.height - height) : 0;
    const compact = lowered > 0;
    const levelsList = layoutRewardTrackDetails(TASK_HINT_Y - lowered, compact).list;
    const themeKey = Object.hasOwn(THEMES, track.theme) ? track.theme : 'blue';
    const theme = THEMES[themeKey];
    const layout = buildRewardTrackPrizeLayout(track.prizes, PRIZE_CONTENT_WIDTH, PRIZE_WIDTH, MIN_PRIZE_SPACING);
    // The page the track's points are on, kept as the track changes.
    const [ page, setPage ] = useState(() => layout.pageForPoints(track.points));
    const [ filter, setFilter ] = useState(FILTER_ALL);
    const [ hoveredFilter, setHoveredFilter ] = useState(-1);
    const [ selectedTaskId, setSelectedTaskId ] = useState<string | undefined>(undefined);
    // The scroll of `levels`: its top's place in the list, and the share of its range.
    const [ levelsScroll, setLevelsScroll ] = useState({ y: 0, ratio: 0 });
    // The task, active level and list the levels were last scrolled for.
    const [ levelsScrolledFor, setLevelsScrolledFor ] = useState('');
    const [ hoveredTaskId, setHoveredTaskId ] = useState<string | undefined>(undefined);
    const pageIndex = Math.max(0, Math.min(layout.pageCount - 1, page));

    // The window goes back onto a desktop it no longer fits at its place, clear of its edges.
    useEffect(() => {
        const stored = getStoredFramePosition(FRAME_ID);
        const place = placeRef.current ?? (stored && { x: stored.dx, y: stored.dy });

        if (!place || (height === undefined)) return;

        const margin = Math.max(0, Math.min(DESKTOP_MARGIN, Math.floor((desktop.height - height) / 2)));
        const x = Math.min(Math.max(0, place.x), desktop.width - width);
        const y = Math.max(margin, Math.min(place.y, desktop.height - height - margin));

        placeRef.current = { x, y };
        moveFrame(FRAME_ID, { dx: x, dy: y });
    }, [ desktop.width, desktop.height, width, height ]);

    const pagePrizes = (premium: boolean) => track.prizes.filter(prize => (prize.premium === premium) && (layout.pageForPoints(prize.requiredPoints) === pageIndex));
    const pagePoints = [ ...new Set(track.prizes.filter(prize => layout.pageForPoints(prize.requiredPoints) === pageIndex).map(prize => prize.requiredPoints)) ];

    /** One prize, centred on its points. */
    const prizeItem = (prize: RewardTrackPrize): TemplateItem => {
        const claimed = prize.claimed;
        const locked = isRewardTrackPrizePremiumLocked(prize, track);
        const enough = rewardTrackPrizeHasEnoughPoints(prize, track);
        const tooltip = claimed ? 'claimed' : locked ? 'premium' : !isRewardTrackPrizeAvailable(prize, track) ? 'not_enough_points' : 'claim';
        const x = Math.round(layout.xForPoints(prize.requiredPoints, pageIndex) - (PRIZE_WIDTH / 2));

        return {
            key: prize.id,
            from: prize.premium ? 'prize_template_premium' : 'prize_template',
            bindings: {
                '': { alpha: enough ? 1 : NOT_ENOUGH_POINTS_BLEND },
                // The shadow goes while the prize is out of reach.
                'click_region/shadow': { visible: enough },
                click_region: {
                    tooltip: t(`reward_track.rewards.reward_tooltip.${tooltip}`),
                    onPointerTap: () => {
                        if (prize.claimed) return;
                        if (isRewardTrackPrizePremiumLocked(prize, track)) return openRewardTrackPremiumConfirmation(track.id);
                        if (isRewardTrackPrizeClaimable(prize, track)) claimRewardTrackPrize(send, track.id, prize.id);
                    },
                },
                product_icon: {
                    children: (
                        <ProductIconView
                            productTypeId={prize.productItemTypeId}
                            itemTypeId={prize.rewardTypeId}
                            extraParams={prize.extraParams}
                        />
                    ),
                },
                quantity_container: { visible: prize.rewardAmount > 1 },
                'quantity_container/@0': { caption: String(prize.rewardAmount), setCaptionAfterBuild: true },
                claimed_icon: { visible: claimed },
                locked_icon: { visible: locked },
            },
            arrange: ({ root, find }) => {
                root()?.setX(x);

                if (prize.rewardAmount > 1) {
                    const icon = find('product_icon');

                    icon?.setY(icon.y - QUANTITY_ICON_RISE);
                }
            },
        };
    };

    const pointItem = (points: number): TemplateItem => ({
        key: String(points),
        from: 'point_indicator_template',
        bindings: {
            available_icon: { asset: rewardTrackAsset((track.points >= points) ? 'reward_track_available_icon' : 'reward_track_not_available_icon') },
            points_txt: { caption: String(points), setCaptionAfterBuild: true },
        },
        arrange: ({ root }) => root()?.setX(Math.round(layout.xForPoints(points, pageIndex) - (POINT_INDICATOR_WIDTH / 2))),
    });

    // The claimable prizes on earlier and later pages.
    const unclaimed = track.prizes.filter(prize => isRewardTrackPrizeClaimable(prize, track) && (layout.pageForPoints(prize.requiredPoints) !== pageIndex));
    const previousUnclaimed = unclaimed.filter(prize => layout.pageForPoints(prize.requiredPoints) < pageIndex).length;
    const nextUnclaimed = unclaimed.length - previousUnclaimed;

    const tasks = track.tasks.filter(task => matchesFilter(task, filter));
    // With no task selected, or one the filter hides, the first one listed is selected; none only
    // while none is listed.
    const selectedTask = tasks.find(task => task.id === selectedTaskId) ?? tasks[0];

    const mainBar: RewardTrackBarTarget = { key: 'main', width: MAIN_BAR_WIDTH, colored: false, ratio: layout.xForPoints(track.points, pageIndex) / MAIN_BAR_WIDTH, levelIndex: -1 };
    const drawBar = useRewardTrackBars([
        mainBar,
        ...tasks.map(taskBar),
        ...(selectedTask ? selectedTask.levels.map((_, index) => levelBar(selectedTask, index)) : []),
    ], track);
    const showsPremiumUpgrade = track.hasPremiumConfig && !track.premium;

    /**
     * With more levels than fit, the list scrolls just far enough for the active level to show, from
     * where this window last scrolled it.
     */
    const scrollToActiveLevel = (task: RewardTrackTask) => {
        const count = task.levels.length;
        const maxScroll = (count * LEVEL_HEIGHT) + (Math.max(0, count - 1) * levelsList.spacing) - levelsList.height;

        if (maxScroll <= 0) {
            setLevelsScroll({ y: 0, ratio: 0 });

            return;
        }

        const top = getRewardTrackTaskActiveLevelIndex(task) * (LEVEL_HEIGHT + levelsList.spacing);
        const bottom = top + LEVEL_HEIGHT;
        const visibleY = Math.min(levelsScroll.y, maxScroll);
        let y = visibleY;

        if (top < visibleY) y = top;
        else if (bottom > (visibleY + levelsList.height)) y = bottom - levelsList.height;

        if (y !== levelsScroll.y) setLevelsScroll({ y, ratio: y / maxScroll });
    };

    const levelsShown = selectedTask ? `${selectedTask.id}:${getRewardTrackTaskActiveLevelIndex(selectedTask)}:${levelsList.height}` : '';

    // Set while rendering, the way React adjusts state to its inputs: the filter's selection, and the
    // levels' scroll for another task, its next level or a list of another height.
    if (selectedTask?.id !== selectedTaskId) setSelectedTaskId(selectedTask?.id);

    if (levelsShown !== levelsScrolledFor) {
        setLevelsScrolledFor(levelsShown);

        if (selectedTask) scrollToActiveLevel(selectedTask);
    }

    const taskItem = (task: RewardTrackTask): TemplateItem => {
        const level = getRewardTrackTaskActiveLevel(task);
        const progress = drawBar(taskBar(task));
        const selected = task.id === selectedTask?.id;
        const hovered = task.id === hoveredTaskId;
        const name = `reward_track.${track.id}.task.${task.id}`;

        return {
            key: task.id,
            from: 'task_template',
            bindings: {
                '': {
                    onPointerTap: () => {
                        setSelectedTaskId(task.id);
                        scrollToActiveLevel(task);
                    },
                    onPointerOver: () => setHoveredTaskId(task.id),
                    onPointerOut: () => setHoveredTaskId(current => ((current === task.id) ? undefined : current)),
                },
                task_border: { color: selected ? theme.active : hovered ? theme.light : TASK_BORDER_COLOR },
                task_name: { caption: t(`${name}.name`, `${name}.name`), setCaptionAfterBuild: true },
                task_description: { caption: t(`${name}.desc`, `${name}.desc`), setCaptionAfterBuild: true },
                task_image: { asset: rewardTrackAsset(getRewardTrackTaskIconAssetName(track.id, task)) },
                task_progress_txt: { caption: `${task.progressCount} / ${level?.requiredCount ?? 0}`, setCaptionAfterBuild: true },
                track_reward_txt: { caption: String(level?.pointsReward ?? 0), setCaptionAfterBuild: true },
                'loading_bar/progress/loading_bar': { color: progress.color },
            },
            arrange: (windows) => {
                arrangeRewardTrackTaskRow(windows);
                windows.find('loading_bar/progress')?.setWidth(progress.fillWidth);
            },
        };
    };

    const levelItems = (task: RewardTrackTask): TemplateItem[] => {
        const activeIndex = getRewardTrackTaskActiveLevelIndex(task);

        return task.levels.map((level, index): TemplateItem => {
            const ratio = getRewardTrackTaskProgressRatio(task, level);
            const progress = drawBar(levelBar(task, index));

            return {
                key: String(index),
                from: 'level_template',
                bindings: {
                    level_name: { caption: t('reward_track.levels.level', '', { level: String(index + 1) }), setCaptionAfterBuild: true },
                    level_reward_txt: { caption: String(level.pointsReward), setCaptionAfterBuild: true },
                    level_progress_txt: { caption: `${task.progressCount} / ${level.requiredCount}`, setCaptionAfterBuild: true },
                    completed_icon: { visible: ratio >= 1 },
                    locked_icon: { visible: false },
                    level_border: { color: (index === activeIndex) ? theme.active : TASK_BORDER_COLOR },
                    'loading_bar/progress/loading_bar': { color: progress.color },
                },
                arrange: ({ find }) => find('loading_bar/progress')?.setWidth(progress.fillWidth),
            };
        });
    };

    // The hint's button shows only with the hotel's link for it.
    const hintKey = selectedTask ? `reward_track.${track.id}.task.${selectedTask.id}.hint` : '';
    const configuredLink = selectedTask ? config[`${hintKey}.internal_link`] : undefined;
    const hintLink = (typeof configuredLink === 'string') ? configuredLink : '';

    const tabCaptions = FILTER_KEYS.map(key => t(key));
    const tabCaptionWidths = measureTabCaptions(template, tabCaptions);
    const tabWidths = tabCaptionWidths.map(rewardTrackTabWidth);
    // A tab is narrower than its caption only below the title, whose place does not matter there.
    const shownTabWidths = layoutRewardTrackTabs(tabWidths, TAB_SPACING, TASK_LIST_HEADER_WIDTH, 0, false).widths;
    const premiumLabelsStacked = isRewardTrackPremiumStacked(measurePremiumLabels(template, PREMIUM_LABEL_KEYS.map(key => t(key))));

    const filterBindings = (index: number): TemplateBindings => {
        const active = filter === index;
        const cut = isRewardTrackTabCut(tabCaptionWidths[index], shownTabWidths[index]);
        const prefix = `tab_selection/@${index}`;

        return {
            [prefix]: {
                tooltip: cut ? tabCaptions[index] : undefined,
                onPointerTap: () => setFilter(index),
                onPointerOver: () => setHoveredFilter(index),
                onPointerOut: () => setHoveredFilter(current => ((current === index) ? -1 : current)),
            },
            [`${prefix}/selected_view`]: { visible: active },
            [`${prefix}/notselected_shape`]: { visible: !active, color: (!active && (hoveredFilter === index)) ? theme.light : undefined },
            [`${prefix}/button_text`]: { caption: tabCaptions[index], color: active ? TAB_TEXT_SELECTED : TAB_TEXT_NOT_SELECTED, crop: cut, setCaptionAfterBuild: true },
        };
    };

    const mainFill = drawBar(mainBar).fillWidth;

    const bindings: TemplateBindings = {
        own_avatar: {
            children: (
                <AvatarImage
                    figure={figure}
                    gender={gender}
                    direction={2}
                />
            ),
        },
        track_title_txt: { caption: t(`reward_track.${track.id}.name`, `reward_track.${track.id}.name`), setCaptionAfterBuild: true },
        track_desc_txt: { caption: t(`reward_track.${track.id}.desc`, `reward_track.${track.id}.desc`), setCaptionAfterBuild: true },
        track_instructions_txt: { caption: t(`reward_track.${track.id}.info`, `reward_track.${track.id}.info`), setCaptionAfterBuild: true },
        points_total_collected_txt: { caption: String(track.points), setCaptionAfterBuild: true },
        rewards_collected_txt: { caption: t('reward_track.profile.rewards_collected', '', { progress: String(getRewardTrackClaimedPrizeCount(track)), total: String(track.prizes.length) }), setCaptionAfterBuild: true },

        premium_tier_cont: { visible: track.hasPremiumConfig },
        premium_image: { asset: premiumLabelsStacked ? rewardTrackAsset('reward_track_reward_gift_premium') : undefined },
        prize_content: { items: [ ...pagePrizes(false).map(prizeItem), ...pagePrizes(true).map(prizeItem) ] },
        points_indicator: { items: pagePoints.map(pointItem) },
        previous_btn: { disableSection: pageIndex <= 0, onPointerTap: () => setPage(Math.max(0, pageIndex - 1)) },
        next_btn: { disableSection: pageIndex >= (layout.pageCount - 1), onPointerTap: () => setPage(Math.min(layout.pageCount - 1, pageIndex + 1)) },
        previous_unclaimed_indicator: { visible: previousUnclaimed > 0 },
        previous_unclaimed_count: { caption: String(previousUnclaimed), setCaptionAfterBuild: true },
        next_unclaimed_indicator: { visible: nextUnclaimed > 0 },
        next_unclaimed_count: { caption: String(nextUnclaimed), setCaptionAfterBuild: true },

        tasks_completion_txt: { caption: t('reward_track.tasks.progress', '', { progress: String(getRewardTrackCompletedTaskCount(track)), total: String(track.tasks.length) }), setCaptionAfterBuild: true },
        ...filterBindings(FILTER_ALL),
        ...filterBindings(FILTER_IN_PROGRESS),
        ...filterBindings(FILTER_COMPLETED),
        tasks: { items: tasks.map(taskItem) },
        reward_info: { visible: !showsPremiumUpgrade },
        reward_info_not_premium: { visible: showsPremiumUpgrade },
        get_premium_btn: { onPointerTap: () => openRewardTrackPremiumConfirmation(track.id) },

        task_info: { visible: !!selectedTask },
        ...(selectedTask && {
            task_info_img: { asset: rewardTrackAsset(getRewardTrackTaskIconAssetName(track.id, selectedTask)), zoom: compact ? 1 : 2 },
            task_info_name: { caption: t(`reward_track.${track.id}.task.${selectedTask.id}.name`, `reward_track.${track.id}.task.${selectedTask.id}.name`), setCaptionAfterBuild: true },
            task_info_description: { caption: t(`reward_track.${track.id}.task.${selectedTask.id}.desc`, `reward_track.${track.id}.task.${selectedTask.id}.desc`), setCaptionAfterBuild: true },
            task_hint_text: { caption: t(`${hintKey}.desc`, `${hintKey}.desc`), setCaptionAfterBuild: true },
            hint_redirect_btn: { visible: hintLink !== '', caption: t(`${hintKey}.button_text`, `${hintKey}.button_text`), onPointerTap: () => openClientLink(send, hintLink) },
            levels: { items: levelItems(selectedTask), scrollV: levelsScroll.ratio },
        }),
    };

    const arrange = (windows: TemplateWindows) => {
        const { find } = windows;

        arrangeRewardTrackPremiumTier(windows);
        arrangeRewardTrackTaskList(windows, tabWidths, compact);
        arrangeRewardTrackDetails(windows, hintLink !== '', compact);

        // The fill, and its rounded end shape 4 past it until it reaches the end.
        find('track/loading_bar/progress')?.setWidth(mainFill);
        find('track/loading_bar/progress/loading_bar/shape')?.setWidth((mainFill >= (MAIN_BAR_WIDTH - MAIN_BAR_SHAPE_OVERHANG)) ? MAIN_BAR_WIDTH : (mainFill + MAIN_BAR_SHAPE_OVERHANG));
    };

    return (
        <TemplateWindow
            id={TEMPLATE}
            frame={frame}
            height={height}
            bindings={bindings}
            arrange={arrange}
            tagColors={THEME_TAG_COLORS[themeKey]}
        />
    );
};
