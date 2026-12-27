/**
 * The daily tasks window and the unclaimed tasks window (`DailyTasksView`, `UnclaimedTasksView`).
 * Both take their task and reward templates from the main one.
 *
 * While shown, the list is asked for again when it is empty or ran out more than 5 seconds ago. A
 * task completed while its bar shows stays drawn active until the bar has filled to the end.
 */
import type { IDailyTaskInfo, IDailyTaskReward } from '@nitrodevco/nitro-packets';
import { DAILY_TASK_STATUS_ACTIVE, DAILY_TASK_STATUS_CLAIMED } from '@nitrodevco/nitro-packets';
import { useEffect } from 'react';

import { claimDailyTask, finishDailyTaskCompletion, getDailyTaskSecondsLeft, hideDailyTasks, isDailyTaskExpired, openClubCatalogPage, requestDailyTasks, showUnclaimedDailyTasks } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useDailyTasksStore } from '#base/context/daily-tasks';
import { useInterpolate, useTranslation } from '#base/context/system';
import { useOwnHasClub } from '#base/context/user';
import { useClock } from '#base/hooks';
import { findTemplateChild, TemplateBindings, TemplateItem, TemplateWindow, TemplateWindows, useTemplate, useTemplateFrame } from '#base/theme';
import { GetFriendlyTime } from '#base/utils';
import { ProductIconView } from '#base/views/shared/ProductIconView';
import { QuestProgressBar } from '#base/views/shared/QuestProgressBar';

const TEMPLATE = 'habbo-quest-engine-com/daily_tasks_xml';
const UNCLAIMED_TEMPLATE = 'habbo-quest-engine-com/dailytasks_unclaimed_xml';

/** The colours of a task's ground, title bar and reward header. */
const ACTIVE_COLORS = [ 15916471, 15511865, 15714445 ];
const COMPLETED_COLORS = [ 13033652, 4960837, 10931858 ];
const BONUS_COLORS = [ 15725493, 14208611, 14804370 ];

/** How often the title is updated, and how far past its end a task asks for the list again. */
const UPDATE_INTERVAL_MS = 500;
const STALE_SECONDS = -5;

/** The frame's header height and the most tasks the list grows to. */
const FRAME_HEADER_HEIGHT = 33;
const MAX_VISIBLE_TASKS = 4;

/** `new ProgressBar(.., progressBarContainer.width - 8, ..)`. */
const PROGRESS_BAR_WIDTH = 102;

/** Draws both windows; their library is loaded only while either is shown. */
export const DailyTasksView = () => {
    const isOpen = useDailyTasksStore(x => x.shown || x.unclaimedShown);

    return isOpen ? <DailyTasksWindows /> : null;
};

const DailyTasksWindows = () => {
    const shown = useDailyTasksStore(x => x.shown);
    const unclaimedShown = useDailyTasksStore(x => x.unclaimedShown);
    const tasks = useDailyTasksStore(x => x.tasks);
    const completingTaskIds = useDailyTasksStore(x => x.completingTaskIds);
    const hasClub = useOwnHasClub();
    const t = useTranslation();
    const interpolate = useInterpolate();
    const mainTemplate = useTemplate(TEMPLATE);
    const { send } = useWebSocketContext();
    const frame = useTemplateFrame({ id: 'daily_tasks', defaultPosition: { x: 43, y: 37 }, resizeDirection: 'none', onClose: hideDailyTasks });
    const unclaimedFrame = useTemplateFrame({ id: 'daily_tasks_unclaimed', defaultPosition: { x: 43, y: 37 }, resizeDirection: 'none', onClose: () => showUnclaimedDailyTasks(false) });
    const now = useClock('epoch', UPDATE_INTERVAL_MS, shown);

    const longestSecondsLeft = tasks.reduce((longest, task) => Math.max(longest, getDailyTaskSecondsLeft(task, now)), 0);
    const needsTasks = shown && ((tasks.length === 0) || (longestSecondsLeft < STALE_SECONDS));

    useEffect(() => {
        if (needsTasks) requestDailyTasks(send);
    }, [ needsTasks, now, send ]);

    const taskTemplate = mainTemplate ? findTemplateChild(mainTemplate.elements, 'task_template') : undefined;
    const rewardTemplate = taskTemplate ? findTemplateChild(taskTemplate.children, 'reward_template') : undefined;

    if (!taskTemplate || !rewardTemplate) return null;

    const currentTasks = tasks.filter(task => !isDailyTaskExpired(task, now));
    const expiredTasks = tasks.filter(task => isDailyTaskExpired(task, now));

    const rewardItem = (reward: IDailyTaskReward, index: number): TemplateItem => ({
        key: String(index),
        from: rewardTemplate,
        bindings: {
            reward_amount_border: { visible: reward.amount > 1 },
            reward_amount_text: { caption: `x${reward.amount}`, setCaptionAfterBuild: true },
            reward_display_widget: {
                children: (
                    <ProductIconView
                        productTypeId={reward.productItemTypeId}
                        itemTypeId={reward.rewardTypeId}
                        extraParams={reward.extraParams}
                    />
                ),
            },
        },
        // Without the amount the icon is centred in its box.
        arrange: ({ find }) => {
            const widget = find('reward_display_widget');

            if ((reward.amount <= 1) && widget?.parent) widget.setY((widget.parent.height / 2) - (widget.height / 2));
        },
    });

    const taskItem = (task: IDailyTaskInfo): TemplateItem => {
        // Completed while its bar showed: drawn active until the bar has filled to the end.
        const completing = completingTaskIds.includes(task.taskId);
        const active = completing || (task.status === DAILY_TASK_STATUS_ACTIVE);
        const [ ground, title, reward ] = task.isBonus ? BONUS_COLORS : (active ? ACTIVE_COLORS : COMPLETED_COLORS);
        const claimed = task.status === DAILY_TASK_STATUS_CLAIMED;

        return {
            key: String(task.taskId),
            from: taskTemplate,
            bindings: {
                '': { color: ground },
                task_name_cont: { color: title },
                reward_title_border: { color: reward },
                task_title_txt: { caption: t(`dailytask.${task.taskCode}.name`, `dailytask.${task.taskCode}.name`), setCaptionAfterBuild: true },
                task_desc_txt: { caption: t(`dailytask.${task.taskCode}.desc`, `dailytask.${task.taskCode}.desc`) },
                info_hover_region: { tooltip: t(`dailytask.${task.taskCode}.hint`, `dailytask.${task.taskCode}.hint`) },
                task_static_bitmap: { asset: interpolate(`\${image.library.dailytasks.url}${task.taskCode}${task.imageVersion}.png`) },
                rewards_list: { items: task.rewards.map(rewardItem) },
                completion_cont: { visible: !active },
                claim_button_container: { visible: !active },
                claim_button: { disabled: claimed, onPointerTap: claimed ? undefined : () => claimDailyTask(send, task.taskId) },
                claim_txt: { caption: t(claimed ? 'dailytasks.claimed' : 'dailytasks.claim'), setCaptionAfterBuild: true },
                progress_bar_wrapper: {
                    visible: active,
                    children: active && (
                        <QuestProgressBar
                            x={0}
                            y={0}
                            width={PROGRESS_BAR_WIDTH}
                            current={completing ? task.requiredRepeats : task.repeats}
                            max={task.requiredRepeats}
                            levelKey={task.taskId}
                            scoreAtStartOfLevel={0}
                            caption={progress => t('quests.tracker.progress', '', { progress: String(Math.floor((progress / Math.max(1, task.requiredRepeats)) * 100)) })}
                            onSettled={completing ? () => finishDailyTaskCompletion(task.taskId) : undefined}
                        />
                    ),
                },
            },
        };
    };

    const title = (longestSecondsLeft > 0)
        ? `${t('dailytasks.title')} - ${t('dailytasks.refreshes', 'Refresh in %time', { time: GetFriendlyTime(t, longestSecondsLeft) })}`
        : t('dailytasks.title');
    const showExtra = expiredTasks.length > 0;

    const bindings: TemplateBindings = {
        '': { caption: title },
        extra_cont: { visible: showExtra },
        unclaimed_btn: { onPointerTap: () => showUnclaimedDailyTasks(true) },
        tasks_list: { items: currentTasks.map(taskItem) },
        hc_info_text: { caption: hasClub ? t('hc.has.double_duckets.info', 'You get double duckets as you are an HC member!') : t('hc.get.double_duckets.info', 'Get HC membership to gain double duckets!') },
        get_hc_btn: { visible: !hasClub, onPointerTap: () => openClubCatalogPage('hc_membership') },
    };

    const arrange = ({ find, root }: TemplateWindows) => {
        const window = root();
        const main = find('main_cont');
        const extra = find('extra_cont');
        const list = find('tasks_list');
        const hcInfo = find('hc_info_cont');

        if (!window || !main || !extra || !list || !hcInfo) return;

        const spacing = 5;
        const listSpacing = 8;
        const extraHeight = showExtra ? extra.height + spacing : 0;

        list.setHeight((Math.min(Math.max(currentTasks.length, 1), MAX_VISIBLE_TASKS) * (taskTemplate.height + listSpacing)) - listSpacing);
        window.setHeight(FRAME_HEADER_HEIGHT + extraHeight + list.height + spacing + hcInfo.height + spacing);
        window.setWidth(window.minWidth);
        extra.setWidth(window.width);
        hcInfo.setWidth(window.width);
    };

    return (
        <>
            {shown && (
                <TemplateWindow
                    id={TEMPLATE}
                    frame={frame}
                    bindings={bindings}
                    arrange={arrange}
                />
            )}
            {unclaimedShown && (
                <TemplateWindow
                    id={UNCLAIMED_TEMPLATE}
                    frame={unclaimedFrame}
                    bindings={{ tasks_list: { items: expiredTasks.map(taskItem), autoHideScrollBar: false } }}
                />
            )}
        </>
    );
};
