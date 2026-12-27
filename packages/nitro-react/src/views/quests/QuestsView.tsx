/**
 * The quest list (`QuestsList`): one `QuestEntry` item per quest, refreshed every second, which
 * counts a seasonal quest's time down.
 *
 * `waitPeriodSeconds` is no field of the packet, so the delayed quest texts (`delay_desc_txt`,
 * `quests.list.questdelayed`) stay hidden.
 */
import { useEffect, useRef } from 'react';

import { acceptQuest, rejectQuest } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useQuestsStore } from '#base/context/quests';
import { useConfigData, useTranslation, useWindowActions } from '#base/context/system';
import { useOwnHasClub } from '#base/context/user';
import { useClock, useViewportSize } from '#base/hooks';
import { TemplateWindow, useTemplateFrame, useTemplateLibrary } from '#base/theme';

import { EntryContext, isEntryShown, QUEST_LIBRARY, questEntry } from './questEntries';

const LIBRARY = QUEST_LIBRARY;

/** The `Quests` layout's size, for centring. */
const WINDOW_WIDTH = 512;
const WINDOW_HEIGHT = 448;
const QUEST_LIST_SPACING = 10;
const REFRESH_MS = 1000;

export const QuestsView = ({ onClose }: { onClose: () => void }) => {
    const t = useTranslation();
    const config = useConfigData();
    const quests = useQuestsStore(x => x.quests);
    const hasClub = useOwnHasClub();
    const templates = useTemplateLibrary(LIBRARY);
    const { showWindow } = useWindowActions();
    const { send } = useWebSocketContext();
    const viewport = useViewportSize();
    const rejected = useRef(new Set<number>());
    const frame = useTemplateFrame({ id: 'quests', defaultPosition: { x: Math.round((viewport.width - WINDOW_WIDTH) / 2), y: Math.round((viewport.height - WINDOW_HEIGHT) / 2) }, onClose });

    const now = useClock('epoch', REFRESH_MS);

    // A taken seasonal quest whose time ran out is rejected.
    useEffect(() => {
        for (const quest of quests) {
            if (!quest.isSeasonal || !quest.accepted || isEntryShown(quest, now) || rejected.current.has(quest.id)) continue;

            rejected.current.add(quest.id);
            rejectQuest(send, quest.id);
        }
    }, [ quests, now, send ]);

    if (!templates) return null;

    const context: EntryContext = { templates, config, t, now, onAccept: id => acceptQuest(send, id), onCancel: id => rejectQuest(send, id) };

    return (
        <TemplateWindow
            id={`${LIBRARY}/Quests`}
            frame={frame}
            bindings={{
                quest_list: { spacing: QUEST_LIST_SPACING, items: quests.map((quest, index) => questEntry(quest, index, context)) },
                hc_info_text: {
                    caption: hasClub
                        ? t('hc.has.double_duckets.info', 'You get double duckets as you are an HC member!')
                        : t('hc.get.double_duckets.info', 'Get HC membership to gain double duckets!'),
                },
                get_hc_btn: { visible: !hasClub, onPointerTap: () => showWindow('catalog', { pageName: 'hc_membership' }) },
            }}
        />
    );
};
