/**
 * One campaign chain's quest tracker: AS3 `quest/QuestTracker` over the
 * `habbo-quest-engine-com/QuestTracker` template, docked in the toolbar's extension column
 * (`attachExtension("quest_tracker_N")`), filled as `refreshTrackerDetails` fills it: the quest's
 * name in `quests.tracker.caption`, its description, the Details link while in a room (`onMoreInfo`
 * -> `QuestDetails.showDetails`), the quest picture (`setupQuestImage`) and a `ProgressBar` added
 * to `content_cont` at (10, 87), 162 wide, frameless, with `quests.tracker.progress` over it
 * (the shared `QuestProgressBar`, growing towards the progress as `updateView` does). Where the window
 * is and which of its pictures shows - its slide in, the nudge, the prompt pictures (`prompt_pic_*`) and
 * a completed quest's tick (`success_pic_*`) - is `QuestTrackerAnimation`'s, through the store.
 */
import type { IQuestMessageData } from '@nitrodevco/nitro-packets';

import { isQuestWithPrompts, moveQuestTracker, toggleQuestDetails, TRACKER_PROMPT_FRAMES } from '#base/commands';
import { QuestTrackerState } from '#base/context/quests';
import { useIsInRoom } from '#base/context/room';
import { useTranslation } from '#base/context/system';
import { Box, TemplateBindings, TemplateWindow, useTemplateLibrary } from '#base/theme';
import { QuestProgressBar } from '#base/views/shared/QuestProgressBar';

import { QUEST_LIBRARY, questKey, questPicture } from './questEntries';

/** `QuestTracker.PROGRESS_BAR_WIDTH` and `PROGRESS_BAR_LOC`. */
const PROGRESS_BAR_WIDTH = 162;
const PROGRESS_BAR_X = 10;
const PROGRESS_BAR_Y = 87;

/** The layout's size: the `quest_tracker` container. */
const WIDTH = 192;
const HEIGHT = 132;

/** `HabboQuestEngine.setupPromptFrameImage`. */
const promptPicture = (quest: IQuestMessageData, frame: string) => `\${image.library.questing.url}${`${quest.campaignCode}_${quest.localizationCode}${quest.imageVersion}_${frame}`.toLowerCase()}.png`;

export interface QuestTrackerViewProps {
    /** The chain it is kept by (`campaignChainCode`). */
    chainCode: string;
    tracker: QuestTrackerState;
}

export const QuestTrackerView = ({ chainCode, tracker }: QuestTrackerViewProps) => {
    const { quest, x, successFrame, promptFrame } = tracker;
    const t = useTranslation();
    const templates = useTemplateLibrary(QUEST_LIBRARY);
    const inRoom = useIsInRoom();

    if (!templates) return null;

    const name = t(`${questKey(quest)}.name`, `${questKey(quest)}.name`);
    // `refreshTrackerDetails`: `ceil(100 * completedSteps / totalSteps)` of 100.
    const progress = quest.totalSteps > 0 ? Math.ceil((100 * quest.completedSteps) / quest.totalSteps) : 0;
    const hasPrompts = isQuestWithPrompts(quest);

    const bindings: TemplateBindings = {
        // `draggable_with_mouse`, docked in `extension_grid`, a vertical list that puts it back in its slot
        // after every move: the tracker only slides sideways, by the pointer or by itself.
        quest_tracker: { arrangedIn: 'vertical', moved: { x, y: 0 }, onMoved: moved => moveQuestTracker(chainCode, moved.x) },
        quest_header_txt: { caption: t('quests.tracker.caption', 'quests.tracker.caption', { quest_name: name }) },
        desc_txt: { caption: t(`${questKey(quest)}.desc`, `${questKey(quest)}.desc`) },
        // `more_info_region` is the hit (`onMoreInfo`); the text over it takes the tap too, as Flash's mouse-disabled text lets it through.
        more_info_txt: { visible: inRoom, onPointerTap: () => toggleQuestDetails(quest) },
        more_info_region: { visible: inRoom, onPointerTap: () => toggleQuestDetails(quest) },
        quest_pic_bitmap: { asset: questPicture(quest), visible: !promptFrame },
        // `new ProgressBar(_questEngine, content_cont, 162, "quests.tracker.progress", false, PROGRESS_BAR_LOC)` - no frame.
        content_cont: {
            children: (
                <QuestProgressBar
                    x={PROGRESS_BAR_X}
                    y={PROGRESS_BAR_Y}
                    width={PROGRESS_BAR_WIDTH}
                    current={progress}
                    max={100}
                    levelKey={quest.id}
                    scoreAtStartOfLevel={0}
                    hasFrame={false}
                    // `registerParameter(progressKey, "progress", current)`, `"limit"` the max.
                    caption={(current, limit) => t('quests.tracker.progress', 'quests.tracker.progress', { progress: String(current), limit: String(limit) })}
                />
            ),
        },
    };

    for (let n = 1; n <= 6; n++) bindings[`success_pic_${n}`] = { visible: successFrame === n };
    for (const letter of TRACKER_PROMPT_FRAMES) bindings[`prompt_pic_${letter}`] = { asset: hasPrompts ? promptPicture(quest, letter) : undefined, visible: promptFrame === letter };

    return (
        // 2 below what is over it, `extension_grid`'s spacing. Its slot in the column, clipped as Flash clips
        // it: the tracker draws into the list's graphic context (`use_parent_graphic_context`), cut at the
        // list's 192 px and at its own rect, both windows clipping by default - what slides out of the
        // column is gone, and takes no press there either (the mask bounds the presses). Nothing to hit
        // of its own.
        <Box
            pointerTransparent
            layout={{ position: 'relative', width: WIDTH, height: HEIGHT, marginTop: 2, flexShrink: 0, overflow: 'hidden' }}
        >
            <TemplateWindow
                id={`${QUEST_LIBRARY}/QuestTracker`}
                bindings={bindings}
            />
        </Box>
    );
};
