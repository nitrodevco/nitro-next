/**
 * What the quest list does - Flash's `quest/QuestsList` and the `HabboQuestEngine` calls it makes:
 * `onToolbarClick` (and `showQuests` over it), `onQuests`, `onAcceptQuest` and `onCancelQuest`.
 */
import { AcceptQuestComposer, ActivateQuestComposer, GetQuestsComposer, GetSeasonalQuestsOnlyComposer, IQuestMessageData, OpenQuestTrackerComposer, RejectQuestComposer, StartCampaignComposer } from '@nitrodevco/nitro-packets';

import { Send } from '#base/context/communication';
import { questsStore } from '#base/context/quests';
import { getRoom } from '#base/context/room';
import { configBoolean, configString, systemStore } from '#base/context/system';

import { QuestTrackerAnimation, TRACKER_FRAME_MS } from './questTrackerAnimation';

/** `HabboQuestEngine.requestQuests`. */
export const requestQuests = (send: Send) => send(new GetQuestsComposer({}));

/** `HabboQuestEngine.requestSeasonalQuests`. */
export const requestSeasonalQuests = (send: Send) => send(new GetSeasonalQuestsOnlyComposer({}));

/**
 * `QuestsList.onToolbarClick` (`QuestController.onToolbarClick` with the seasonal calendar off): the
 * next `QuestsMessage` opens the window, and the quests are asked for - or, with the window up, it
 * closes (`WindowToggle.toggle` on a visible window; the port has no window stacking to bring a
 * covered one to the front instead).
 */
export const toggleQuests = (send: Send) => {
    const { visibleWindows, hideWindow } = systemStore.getState();

    if (visibleWindows.quests) {
        hideWindow('quests');

        return;
    }

    questsStore.getState().setOpenOnQuests(true);
    requestQuests(send);
};

/** `HabboQuestEngine.showQuests`: the progression menu's quests item, for a window not already up. */
export const showQuests = (send: Send) => {
    if (!systemStore.getState().visibleWindows.quests) toggleQuests(send);
};

/** `HabboQuestEngine.isSeasonalQuest`: a campaign under `seasonalQuestCalendar.campaignPrefix`. */
export const isSeasonalCalendarQuest = (quest: IQuestMessageData): boolean => {
    const prefix = configString('seasonalQuestCalendar.campaignPrefix');

    return (prefix !== '') && (quest.campaignCode.indexOf(prefix) === 0);
};

/**
 * `QuestsList.onQuests`: the quests but the seasonal calendar's are kept, and the window opens when it
 * is up or was asked for (`setOpenOnQuestsEvent`, cleared by every answer).
 */
export const onQuests = (quests: IQuestMessageData[]) => {
    const { openOnQuests, setOpenOnQuests, setQuests } = questsStore.getState();
    const { visibleWindows, showWindow } = systemStore.getState();

    setOpenOnQuests(false);
    setQuests(quests.filter(quest => !isSeasonalCalendarQuest(quest)));

    if (!visibleWindows.quests && !openOnQuests) return;

    showWindow('quests');
};

/** `QuestsList.onAcceptQuest`: the entry's `accept_button` (its `id` the quest's). */
export const acceptQuest = (send: Send, questId: number) => send(new AcceptQuestComposer({ questId }));

/** `QuestsList.onCancelQuest`: the entry's `cancel_region`; also an expired seasonal quest still accepted (`refreshEntry`). */
export const rejectQuest = (send: Send, questId: number) => send(new RejectQuestComposer({ questId }));

/** `QuestCompleted`'s `_SafeStr_V16`: `update` shows the prepared dialog this long after `onQuestCompleted`. */
const COMPLETED_DIALOG_DELAY_MS = 2000;

let completedDialogTimer: ReturnType<typeof setTimeout> | undefined;

/** `QuestCompleted.close`, which `onQuest` and `onQuestCancelled` call: the dialog goes. */
export const closeQuestCompleted = () => {
    clearTimeout(completedDialogTimer);
    completedDialogTimer = undefined;
    questsStore.getState().setCompleted(null);
};

/** `QuestCompleted.onQuestCompleted`: with `showDialog`, the dialog for the quest, two seconds on. */
export const onQuestCompleted = (quest: IQuestMessageData, showDialog: boolean) => {
    if (!showDialog) return;

    clearTimeout(completedDialogTimer);
    completedDialogTimer = setTimeout(() => {
        completedDialogTimer = undefined;
        questsStore.getState().setCompleted(quest);
    }, COMPLETED_DIALOG_DELAY_MS);
};

/**
 * `QuestCompleted.onNextQuest` (its `close` tag too): the dialog goes and the tracker is asked for, its
 * quest's details to open with it while `questing.showDetailsForNextQuest`.
 */
export const nextQuest = (send: Send) => {
    closeQuestCompleted();
    questsStore.getState().setOpenForNextQuest(configBoolean('questing.showDetailsForNextQuest'));
    send(new OpenQuestTrackerComposer({}));
};

/** `QuestCompleted.onMoreQuests`: the dialog goes and the quest list opens on the next `QuestsMessage`. */
export const moreQuests = (send: Send) => {
    closeQuestCompleted();
    questsStore.getState().setOpenOnQuests(true);
    requestQuests(send);
};

/* ---- QuestTracker and QuestDetails, as QuestController hands the packets to them ---- */

/** `onNewQuestNotReceived`'s `setTimeout`: how long `OpenQuestTracker` may take to bring the next `Quest` before the tracker hides. */
const NEXT_QUEST_WAIT_MS = 600;

/** `HabboQuestEngine._SafeStr_nK`: the quests with prompt pictures, whose own picture is the `_a` one. */
const QUESTS_WITH_PROMPTS = [ 'MOVEITEM', 'ENTEROTHERSROOM', 'CHANGEFIGURE', 'FINDLIFEGUARDTOWER', 'SCRATCHAPET' ];

/** `HabboQuestEngine.isQuestWithPrompts`. */
export const isQuestWithPrompts = (quest: IQuestMessageData): boolean => QUESTS_WITH_PROMPTS.includes(quest.localizationCode);

/** `QuestMessageData.campaignChainCode`: what a tracker is kept by - a seasonal campaign has one for each of its chains. */
const campaignChainCode = (quest: IQuestMessageData): string => (quest.isSeasonal ? `${quest.campaignCode}.${quest.chainCode}` : quest.campaignCode);

/** What runs a tracker in the store: its animation, what happens once its completed tick is over, and the wait for the next quest. */
interface QuestTrackerRun {
    animation: QuestTrackerAnimation;
    onCompletionShown?: () => void;
    nextQuestTimer?: ReturnType<typeof setTimeout>;
}

const trackerRuns = new Map<string, QuestTrackerRun>();

let trackerTicker: ReturnType<typeof setInterval> | undefined;
let trackersUpdatedAt = 0;

/** The tracker as its animation has it, which the view draws; nothing is set while nothing of it moves. */
const showTracker = (chainCode: string, quest: IQuestMessageData, { x, successFrame, promptFrame }: QuestTrackerAnimation) => {
    const { trackers, setTracker } = questsStore.getState();
    const shown = trackers[chainCode];

    if (shown && (shown.quest === quest) && (shown.x === x) && (shown.successFrame === successFrame) && (shown.promptFrame === promptFrame)) return;

    setTracker(chainCode, { quest, x, successFrame, promptFrame });
};

/** `QuestController.update`: every tracker's `update`. */
const updateTrackers = () => {
    const now = Date.now();
    const msecs = now - trackersUpdatedAt;

    trackersUpdatedAt = now;

    for (const [ chainCode, { animation, onCompletionShown } ] of trackerRuns) {
        const quest = questsStore.getState().trackers[chainCode]?.quest;

        if (!quest || !animation.isRunning) continue;

        const completionShown = animation.update(msecs, isQuestWithPrompts(quest));

        showTracker(chainCode, quest, animation);

        if (completionShown) onCompletionShown?.();
    }

    if ([ ...trackerRuns.values() ].some(({ animation }) => animation.isRunning)) return;

    clearInterval(trackerTicker);
    trackerTicker = undefined;
};

const startTrackerUpdates = () => {
    if (trackerTicker !== undefined) return;

    trackersUpdatedAt = Date.now();
    trackerTicker = setInterval(updateTrackers, TRACKER_FRAME_MS);
};

const hideTracker = (chainCode: string) => {
    clearTimeout(trackerRuns.get(chainCode)?.nextQuestTimer);
    trackerRuns.delete(chainCode);
    questsStore.getState().setTracker(chainCode, null);
};

/** A drag of the tracker, which writes the `x` its animation goes on from. */
export const moveQuestTracker = (chainCode: string, x: number) => {
    const quest = questsStore.getState().trackers[chainCode]?.quest;
    const animation = trackerRuns.get(chainCode)?.animation;

    if (!quest || !animation) return;

    animation.x = x;
    showTracker(chainCode, quest, animation);
};

/** A new session's: no quest, no tracker (`QuestController.dispose`). */
export const resetQuests = () => {
    for (const chainCode of [ ...trackerRuns.keys() ]) hideTracker(chainCode);

    closeQuestCompleted();
    questsStore.getState().reset();
};

/** `QuestDetails.close`. */
export const closeQuestDetails = () => questsStore.getState().setDetails(null);

/**
 * `QuestController.onQuest`: the chain's tracker shows the quest, sliding in when it did not show
 * already (`QuestTracker.onQuest`; a quest with a wait period would hide it, but neither the packet nor
 * anything else in Habbo's clients sets one), the details open for it when
 * `openForNextQuest` was set and close when they were up for nothing (`QuestDetails.onQuest`), and
 * the completed dialog goes (`QuestCompleted.onQuest`).
 */
export const onQuestMessage = (quest: IQuestMessageData) => {
    const { openForNextQuest, setOpenForNextQuest, details, setDetails } = questsStore.getState();
    const chainCode = campaignChainCode(quest);
    const run = trackerRuns.get(chainCode);

    clearTimeout(run?.nextQuestTimer);

    if (run) run.animation.onQuest();
    else trackerRuns.set(chainCode, { animation: new QuestTrackerAnimation() });

    showTracker(chainCode, quest, trackerRuns.get(chainCode)!.animation);
    startTrackerUpdates();

    if (openForNextQuest) {
        setOpenForNextQuest(false);
        setDetails(quest);
    } else if (!details) {
        closeQuestDetails();
    }

    closeQuestCompleted();
};

/**
 * `QuestController.onQuestCompleted`: the chain's tracker plays its tick (`QuestTracker.onQuestCompleted`,
 * `COMPLETED_ANIMATION` over `_SafeStr_N17`'s frames, then `CLOSE_WAIT` 1000 ms); with no dialog
 * coming it then asks for the next quest (`OpenQuestTracker`) and hides unless a `Quest` arrives
 * within 600 ms (`onNewQuestNotReceived`), with one it just hides. The details close when up for
 * this quest (`QuestDetails.onQuestCompleted`), and the dialog is prepared (`QuestCompleted`).
 * A seasonal calendar quest (`IncomingMessages.onQuestCompleted` -> `MainWindow.onSeasonalQuestCompleted`,
 * listening whether the calendar is enabled or not) hides its tracker after the tick instead of
 * asking for the next quest (`forceWindowCloseAfterAnimationsFinished`) and asks for the seasonal quests.
 */
export const onQuestCompletedMessage = (send: Send, quest: IQuestMessageData, showDialog: boolean) => {
    const { details } = questsStore.getState();
    const chainCode = campaignChainCode(quest);
    const seasonal = isSeasonalCalendarQuest(quest);
    const run = trackerRuns.get(chainCode);

    if (run) {
        run.onCompletionShown = () => {
            if (showDialog || seasonal) {
                hideTracker(chainCode);

                return;
            }

            run.nextQuestTimer = setTimeout(() => hideTracker(chainCode), NEXT_QUEST_WAIT_MS);
            send(new OpenQuestTrackerComposer({}));
        };
        run.animation.onQuestCompleted();
        showTracker(chainCode, quest, run.animation);
        startTrackerUpdates();
    }

    if (!details || (details.id === quest.id)) closeQuestDetails();

    onQuestCompleted(quest, showDialog);

    if (seasonal) requestSeasonalQuests(send);
};

/**
 * `IncomingMessages.onQuestCancelled`: `QuestController.onQuestCancelled` - the chain's tracker goes
 * (its slide out never shows: see `QuestTrackerAnimation`), the details close for its campaign, the
 * dialog goes - then, for a quest that ran out of time, the `quests.expired` alert.
 */
export const onQuestCancelledMessage = (quest: IQuestMessageData, expired: boolean) => {
    const { details } = questsStore.getState();
    const chainCode = campaignChainCode(quest);

    hideTracker(chainCode);

    if (!details || (campaignChainCode(details) === chainCode)) closeQuestDetails();

    closeQuestCompleted();

    if (!expired) return;

    const { getLocalizationValue, showSimpleAlert } = systemStore.getState();

    showSimpleAlert({ caption: getLocalizationValue('quests.expired.title'), message: getLocalizationValue('quests.expired.body') });
};

/** `QuestController.onRoomExit` (`CloseConnection`): the details close; the trackers' Details link hides with the room (drawn from the room state). */
export const onQuestRoomExit = () => closeQuestDetails();

/** `QuestTracker.onMoreInfo` -> `QuestDetails.showDetails`: the details for the quest, or closed when up for it already. */
export const toggleQuestDetails = (quest: IQuestMessageData) => {
    const { details, setDetails } = questsStore.getState();

    if (details && (details.id === quest.id)) {
        setDetails(null);

        return;
    }

    setDetails(quest);
};

/** `QuestDetails.onAcceptQuest`: `AcceptQuest` in a room, `ActivateQuest` outside one; the window closes. */
export const acceptQuestFromDetails = (send: Send, quest: IQuestMessageData) => {
    if (getRoom()) send(new AcceptQuestComposer({ questId: quest.id }));
    else send(new ActivateQuestComposer({ questId: quest.id }));

    closeQuestDetails();
};

/**
 * `CitizenshipVipQuestsPromoExtension.onCitizenshipQuestPromoEnabled`: the server says the account's
 * free HC is on, and `vip_quests` docks at priority 10 in place of `club_promo` (which it detaches).
 * `HabboToolbar` builds the extension, and so listens, only while
 * `citizenship.vip.quest.promotion.enabled`.
 */
export const onCitizenshipVipQuestsPromoEnabled = () => {
    if (!configBoolean('citizenship.vip.quest.promotion.enabled')) return;

    questsStore.getState().setVipQuestsPromoAttached(true);
};

/** `onButtonClicked`: start the campaign `citizenship.vip.tutorial.quest.campaign.name` names, and undock (`destroyWindow`). */
export const startCitizenshipVipQuests = (send: Send) => {
    send(new StartCampaignComposer({ campaignName: configString('citizenship.vip.tutorial.quest.campaign.name') }));

    questsStore.getState().setVipQuestsPromoAttached(false);
};

/** `onMinMax`: either region flips `_expanded`; `assignState` draws it. */
export const toggleCitizenshipVipQuestsPromo = () => {
    const { vipQuestsPromoExpanded, setVipQuestsPromoExpanded } = questsStore.getState();

    setVipQuestsPromoExpanded(!vipQuestsPromoExpanded);
};
