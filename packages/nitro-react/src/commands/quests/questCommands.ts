/** What the quest list, tracker and details do (`QuestController`). */
import { AcceptQuestComposer, ActivateQuestComposer, GetQuestsComposer, GetSeasonalQuestsOnlyComposer, IQuestMessageData, OpenQuestTrackerComposer, RejectQuestComposer, StartCampaignComposer } from '@nitrodevco/nitro-packets';

import { Send } from '#base/context/communication';
import { questsStore } from '#base/context/quests';
import { getRoom } from '#base/context/room';
import { configBoolean, configString, systemStore } from '#base/context/system';

import { QuestTrackerAnimation, TRACKER_FRAME_MS } from './questTrackerAnimation';

export const requestQuests = (send: Send) => send(new GetQuestsComposer({}));

export const requestSeasonalQuests = (send: Send) => send(new GetSeasonalQuestsOnlyComposer({}));

/**
 * With the window up, it closes, since there is no window stacking to bring a covered one to the
 * front. Otherwise the quests are asked for and the next `QuestsMessage` opens the window.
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

/** The progression menu's quests item, for a window not already up. */
export const showQuests = (send: Send) => {
    if (!systemStore.getState().visibleWindows.quests) toggleQuests(send);
};

/** A campaign under `seasonalQuestCalendar.campaignPrefix`. */
export const isSeasonalCalendarQuest = (quest: IQuestMessageData): boolean => {
    const prefix = configString('seasonalQuestCalendar.campaignPrefix');

    return (prefix !== '') && (quest.campaignCode.indexOf(prefix) === 0);
};

/**
 * Keeps all but the seasonal calendar's quests, and opens the window when it is up or was asked for;
 * every answer clears that request.
 */
export const onQuests = (quests: IQuestMessageData[]) => {
    const { openOnQuests, setOpenOnQuests, setQuests } = questsStore.getState();
    const { visibleWindows, showWindow } = systemStore.getState();

    setOpenOnQuests(false);
    setQuests(quests.filter(quest => !isSeasonalCalendarQuest(quest)));

    if (!visibleWindows.quests && !openOnQuests) return;

    showWindow('quests');
};

export const acceptQuest = (send: Send, questId: number) => send(new AcceptQuestComposer({ questId }));

/** The entry's `cancel_region`; also used for an expired seasonal quest still accepted. */
export const rejectQuest = (send: Send, questId: number) => send(new RejectQuestComposer({ questId }));

/** How long after `onQuestCompleted` the prepared dialog shows. */
const COMPLETED_DIALOG_DELAY_MS = 2000;

let completedDialogTimer: ReturnType<typeof setTimeout> | undefined;

export const closeQuestCompleted = () => {
    clearTimeout(completedDialogTimer);
    completedDialogTimer = undefined;
    questsStore.getState().setCompleted(null);
};

/** With `showDialog`, shows the dialog for the quest two seconds on. */
export const onQuestCompleted = (quest: IQuestMessageData, showDialog: boolean) => {
    if (!showDialog) return;

    clearTimeout(completedDialogTimer);
    completedDialogTimer = setTimeout(() => {
        completedDialogTimer = undefined;
        questsStore.getState().setCompleted(quest);
    }, COMPLETED_DIALOG_DELAY_MS);
};

/**
 * Closes the dialog and asks for the tracker, with the quest's details to open with it while
 * `questing.showDetailsForNextQuest`.
 */
export const nextQuest = (send: Send) => {
    closeQuestCompleted();
    questsStore.getState().setOpenForNextQuest(configBoolean('questing.showDetailsForNextQuest'));
    send(new OpenQuestTrackerComposer({}));
};

/** Closes the dialog; the quest list opens on the next `QuestsMessage`. */
export const moreQuests = (send: Send) => {
    closeQuestCompleted();
    questsStore.getState().setOpenOnQuests(true);
    requestQuests(send);
};

/* ---- QuestTracker and QuestDetails, as QuestController hands the packets to them ---- */

/** How long `OpenQuestTracker` may take to bring the next `Quest` before the tracker hides. */
const NEXT_QUEST_WAIT_MS = 600;

/** The quests with prompt pictures, whose own picture is the `_a` one. */
const QUESTS_WITH_PROMPTS = [ 'MOVEITEM', 'ENTEROTHERSROOM', 'CHANGEFIGURE', 'FINDLIFEGUARDTOWER', 'SCRATCHAPET' ];

export const isQuestWithPrompts = (quest: IQuestMessageData): boolean => QUESTS_WITH_PROMPTS.includes(quest.localizationCode);

/** What a tracker is kept by; a seasonal campaign has one for each of its chains. */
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

/** Writes what the view draws; nothing is set while nothing of it moves. */
const showTracker = (chainCode: string, quest: IQuestMessageData, { x, successFrame, promptFrame }: QuestTrackerAnimation) => {
    const { trackers, setTracker } = questsStore.getState();
    const shown = trackers[chainCode];

    if (shown && (shown.quest === quest) && (shown.x === x) && (shown.successFrame === successFrame) && (shown.promptFrame === promptFrame)) return;

    setTracker(chainCode, { quest, x, successFrame, promptFrame });
};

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

/** A drag writes the `x` the animation goes on from. */
export const moveQuestTracker = (chainCode: string, x: number) => {
    const quest = questsStore.getState().trackers[chainCode]?.quest;
    const animation = trackerRuns.get(chainCode)?.animation;

    if (!quest || !animation) return;

    animation.x = x;
    showTracker(chainCode, quest, animation);
};

/** For a new session: no quest and no tracker. */
export const resetQuests = () => {
    for (const chainCode of [ ...trackerRuns.keys() ]) hideTracker(chainCode);

    closeQuestCompleted();
    questsStore.getState().reset();
};

export const closeQuestDetails = () => questsStore.getState().setDetails(null);

/**
 * The chain's tracker shows the quest, sliding in when it did not show already. A quest with a wait
 * period would hide it, but nothing in Habbo's clients sets one. The details open when
 * `openForNextQuest` was set and close when they were up for nothing, and the completed dialog goes.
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
 * The chain's tracker plays its tick. With no dialog coming it then asks for the next quest
 * (`OpenQuestTracker`) and hides unless a `Quest` arrives in time; with one it just hides. The
 * details close when up for this quest, and the dialog is prepared.
 *
 * A seasonal calendar quest, whether the calendar is enabled or not, hides its tracker after the
 * tick instead of asking for the next quest, and asks for the seasonal quests.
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
 * The chain's tracker goes (its slide out never shows: see `QuestTrackerAnimation`), the details
 * close for its campaign and the dialog goes. A quest that ran out of time then raises the
 * `quests.expired` alert.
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

/** The trackers' Details link hides with the room by itself, as it is drawn from the room state. */
export const onQuestRoomExit = () => closeQuestDetails();

/** Shows the details for the quest, or closes them when already up for it. */
export const toggleQuestDetails = (quest: IQuestMessageData) => {
    const { details, setDetails } = questsStore.getState();

    if (details && (details.id === quest.id)) {
        setDetails(null);

        return;
    }

    setDetails(quest);
};

/** `AcceptQuest` in a room, `ActivateQuest` outside one; the window closes. */
export const acceptQuestFromDetails = (send: Send, quest: IQuestMessageData) => {
    if (getRoom()) send(new AcceptQuestComposer({ questId: quest.id }));
    else send(new ActivateQuestComposer({ questId: quest.id }));

    closeQuestDetails();
};

/**
 * The server says the account's free HC is on: `vip_quests` docks at priority 10 in place of
 * `club_promo`. Only listened for while `citizenship.vip.quest.promotion.enabled`.
 */
export const onCitizenshipVipQuestsPromoEnabled = () => {
    if (!configBoolean('citizenship.vip.quest.promotion.enabled')) return;

    questsStore.getState().setVipQuestsPromoAttached(true);
};

/** Starts the campaign named by `citizenship.vip.tutorial.quest.campaign.name` and undocks. */
export const startCitizenshipVipQuests = (send: Send) => {
    send(new StartCampaignComposer({ campaignName: configString('citizenship.vip.tutorial.quest.campaign.name') }));

    questsStore.getState().setVipQuestsPromoAttached(false);
};

export const toggleCitizenshipVipQuestsPromo = () => {
    const { vipQuestsPromoExpanded, setVipQuestsPromoExpanded } = questsStore.getState();

    setVipQuestsPromoExpanded(!vipQuestsPromoExpanded);
};
