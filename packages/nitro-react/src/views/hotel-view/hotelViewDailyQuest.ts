/**
 * What the daily quest widget and the generic widget's `dailyquest` element share: two layouts with
 * the same named windows. Until the first quest message the layout shows as built.
 */
import type { QuestDailyMessageType } from '@nitrodevco/nitro-packets';

import { dailyQuestChainText, dailyQuestHasNext, dailyQuestName } from '#base/context/system';
import type { TemplateBindings, TemplateWindows } from '#base/theme';

export interface DailyQuestActions {
    accept: (questId: number) => void;
    next: (easy: boolean) => void;
    cancel: () => void;
    go: () => void;
    difficulty: (easy: boolean) => void;
}

/** The texts the hotel's widget settings colour, which only the element's layout has. */
export const DAILY_QUEST_COLORABLE = [ 'next_quest_txt', 'cancel_quest_txt', 'current_quest_txt', 'easy_region/label_txt', 'hard_region/label_txt' ] as const;

const text = (key: string) => `\${${key}}`;

export const dailyQuestBindings = (daily: QuestDailyMessageType | undefined, actions: DailyQuestActions): TemplateBindings => {
    const quest = daily?.quest ?? null;
    const bindings: TemplateBindings = {
        accept_button: { onPointerTap: () => quest && actions.accept(quest.id) },
        go_button: { onPointerTap: actions.go },
        next_quest_region: { onPointerTap: () => quest && actions.next(quest.easy) },
        cancel_quest_region: { onPointerTap: actions.cancel },
        easy_region: { onPointerTap: () => actions.difficulty(true) },
        hard_region: { onPointerTap: () => actions.difficulty(false) },
    };

    if (!daily) return bindings;

    const offered = !!quest && !quest.accepted;
    const accepted = !!quest && quest.accepted;

    return {
        ...bindings,
        caption_txt: { caption: quest ? dailyQuestChainText(quest, 'chaincaption') : text('landing.view.quest.currenttask.alldone.caption') },
        accept_button: { ...bindings.accept_button, visible: offered },
        next_quest_region: { ...bindings.next_quest_region, visible: offered && dailyQuestHasNext(quest, daily.easyQuestCount, daily.hardQuestCount) },
        next_quest_txt: { caption: text(`landing.view.quest.nextquest.${quest?.easy ? 'easy' : 'hard'}`) },
        cancel_quest_region: { ...bindings.cancel_quest_region, visible: accepted },
        current_quest_border: { visible: accepted },
        difficulty_container: { visible: dailyQuestDifficultyVisible(daily) },
        // The difficulty not offered is an underlined link.
        'easy_region/label_txt': { underline: !!quest && !quest.easy },
        'hard_region/label_txt': { underline: !!quest && quest.easy },
    };
};

export const dailyQuestParameters = (daily: QuestDailyMessageType | undefined): Record<string, Record<string, string>> | undefined => (daily?.quest ? { 'landing.view.quest.currenttask': { task: dailyQuestName(daily.quest) } } : undefined);

/** Between the row's children, and before the row. */
const ROW_GAP = 5;

/** Lays the difficulty row out by its texts' widths, keeping its right edge. Returns the row. */
export const arrangeDailyQuestDifficulty = ({ find }: TemplateWindows) => {
    const row = find('difficulty_container');

    if (!row) return undefined;

    const right = row.x + row.width;

    for (const name of [ 'easy_region', 'hard_region' ]) {
        const region = find(name);
        const label = find(`${name}/label_txt`);

        if (!region || !label) continue;

        label.setWidth(label.textWidth);
        region.setWidth(label.width);
    }

    let x = 0;

    for (const child of row.children) {
        child.setX(x);
        x += child.width + ROW_GAP;
    }

    const hard = find('hard_region');

    if (hard) row.setWidth(hard.x + hard.width);

    row.setX(right - row.width);

    return row;
};

/** The header line runs from the title to the row, or to where it ended in the layout. */
export const arrangeDailyQuestHeader = ({ find }: TemplateWindows, row: ReturnType<typeof arrangeDailyQuestDifficulty>, rowVisible: boolean, lineEnd: number) => {
    const line = find('hdr_line');

    if (!line) return;

    line.setWidth(((row && rowVisible) ? (row.x - ROW_GAP) : lineEnd) - line.x);
};

/** Only with a quest on offer, and quests of both difficulties. */
export const dailyQuestDifficultyVisible = (daily: QuestDailyMessageType | undefined) => !!daily?.quest && !daily.quest.accepted && (daily.easyQuestCount > 0) && (daily.hardQuestCount > 0);
