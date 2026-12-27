/**
 * The daily quest on offer (`DailyQuestWidget`). Until a quest message arrives the layout shows as
 * built, and every button only asks the server: the widget changes with the next message.
 *
 * "Another quest" asks for the next one of the same difficulty, and a difficulty for the quest at
 * the same place in its own list. The hotel's text colours do not reach this widget.
 */
import { useState } from 'react';

import { activateDailyQuest, cancelDailyQuest, goToPromotedRoom, requestDailyQuest } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { dailyQuestChainText, HOTEL_VIEW_BOTTOM_SLOT, hotelViewGenericConf, hotelViewPaneWidths, isWideHotelViewSlot, parseHotelViewGenericLayout, useConfigData, useSystemStore } from '#base/context/system';
import { TemplateBindings, TemplateWindow, TemplateWindows } from '#base/theme';

import { arrangeDailyQuestDifficulty, arrangeDailyQuestHeader, dailyQuestBindings, dailyQuestDifficultyVisible, dailyQuestParameters } from './hotelViewDailyQuest';
import { configureHotelViewLayout, hotelViewLayoutBitmap, hotelViewTemplateId, positionAfterAndStretch } from './hotelViewTemplate';

export interface HotelViewDailyQuestWidgetProps {
    slot: number;
    /** The code the slot's schedule chose, or null. */
    code: string | null;
}

export const HotelViewDailyQuestWidget = ({ slot, code }: HotelViewDailyQuestWidgetProps) => {
    const config = useConfigData();
    const { send } = useWebSocketContext();
    const daily = useSystemStore(x => x.hotelViewDailyQuest);
    const [ index, setIndex ] = useState(0);
    // The bottom slot reads slot 0's layout, as in Flash.
    const layoutSlot = (slot === HOTEL_VIEW_BOTTOM_SLOT) ? 0 : slot;
    const wide = isWideHotelViewSlot(layoutSlot);
    const panes = hotelViewPaneWidths(config);
    const layout = parseHotelViewGenericLayout(hotelViewGenericConf(config, layoutSlot, code, 'layout'));
    const quest = daily?.quest ?? null;

    const bindings: TemplateBindings = {
        ...dailyQuestBindings(daily, {
            accept: questId => activateDailyQuest(send, questId),
            next: (easy) => {
                setIndex(index + 1);
                requestDailyQuest(send, easy, index + 1);
            },
            cancel: () => cancelDailyQuest(send),
            go: () => goToPromotedRoom(send, undefined),
            difficulty: easy => requestDailyQuest(send, easy, index),
        }),
        bitmap: { asset: hotelViewLayoutBitmap(layout) },
    };

    if (daily) {
        bindings.info_txt = { caption: quest ? dailyQuestChainText(quest, 'chaininfo') : '${landing.view.quest.currenttask.alldone.info}' };
        bindings.title_txt = { caption: `\${landing.view.quest.title.${quest?.accepted ? 'accepted' : 'notaccepted'}}` };
    }

    const arrange = (windows: TemplateWindows) => {
        // Where the header line ends, before the slot's layout is applied.
        const line = windows.find('hdr_line');
        const lineEnd = line ? (line.x + line.width) : 0;

        configureHotelViewLayout(windows, layout, wide, wide ? panes.left : panes.right);

        if (!daily) return;

        positionAfterAndStretch(windows, 'title_txt', 'hdr_line');
        arrangeDailyQuestHeader(windows, arrangeDailyQuestDifficulty(windows), dailyQuestDifficultyVisible(daily), lineEnd);
    };

    return (
        <TemplateWindow
            id={hotelViewTemplateId('daily_quest')}
            bindings={bindings}
            arrange={arrange}
            parameters={dailyQuestParameters(daily)}
        />
    );
};
