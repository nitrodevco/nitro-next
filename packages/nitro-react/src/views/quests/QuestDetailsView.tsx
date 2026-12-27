/**
 * The quest details window (`QuestDetails`): a bare frame holding one `QuestEntry`, built as the
 * quest list builds it, with the quest's hint and one link under it. The link is the catalogue for a
 * placing or pet quest type, else the navigator when the campaign has a `.searchtag`, else the quest
 * rooms for a seasonal quest whose campaign has `quests.<seasonal prefix>.roomids` (a text, not a
 * config key).
 *
 * Activate sends `AcceptQuest` in a room and `ActivateQuest` outside one, and closes the window;
 * Cancel sends `RejectQuest`. Flash's refresh of a quest still waiting is left out, since nothing in
 * Habbo's clients sets a `waitPeriodSeconds`.
 *
 * Not ported: the seasonal calendar, which Flash closes (going to a quest room) when a quest opened
 * from it is accepted.
 */
import type { IQuestMessageData } from '@nitrodevco/nitro-packets';
import { useMemo, useState } from 'react';

import { acceptQuestFromDetails, closeQuestDetails, goToRoom, rejectQuest, searchNavigator } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useConfigData, useTranslation, useWindowActions } from '#base/context/system';
import { findTemplateChild, measureTemplateText, TemplateWindow, TemplateWindows, useTemplateFrame, useTemplateLibrary } from '#base/theme';
import { configReader, openWebPage } from '#base/utils';

import { campaignKey, EntryContext, QUEST_LIBRARY, questEntry, questKey } from './questEntries';

/** What the frame adds around the entry. */
const FRAME_EXTRA_HEIGHT = 56;
const SPACING = 5;
/** Where the entry goes in the frame. */
const ENTRY_POS = 8;
/** The quest types whose link is the catalogue. */
const CATALOG_LINK_TYPES = [ 'PLACE_ITEM', 'PLACE_FLOOR', 'PLACE_WALLPAPER', 'PET_DRINK', 'PET_EAT' ];

/** The layout's frame. */
const WINDOW_WIDTH = 493;

type Link = 'catalog' | 'navigator' | 'room' | null;

/** One of the quest room ids at random. */
const randomQuestRoomId = (ids: string): number => {
    const list = ids.split(',');

    return Number(list[Math.max(0, Math.min(list.length - 1, Math.floor(Math.random() * list.length)))]);
};

export const QuestDetailsView = ({ quest }: { quest: IQuestMessageData }) => {
    const t = useTranslation();
    const config = useConfigData();
    const templates = useTemplateLibrary(QUEST_LIBRARY);
    const { send } = useWebSocketContext();
    const { showWindow } = useWindowActions();
    const frame = useTemplateFrame({ id: 'quest_details', centered: true, onClose: closeQuestDetails });

    // The entry is filled once; the seasonal time left is not counted down here.
    const [ now ] = useState(() => Date.now());
    const { configString } = configReader(config);
    const hint = t(`${questKey(quest)}.hint`, `${questKey(quest)}.hint`);
    const seasonalPrefix = configString('seasonalQuestCalendar.campaignPrefix');
    const isSeasonal = (seasonalPrefix !== '') && (quest.campaignCode.indexOf(seasonalPrefix) === 0);
    const questRoomIds = t(`quests.${seasonalPrefix}.roomids`, '');
    // In the order the link is chosen.
    const link: Link = CATALOG_LINK_TYPES.includes(quest.type)
        ? 'catalog'
        : (t(`${campaignKey(quest)}.searchtag`, '') !== '')
                ? 'navigator'
                : (isSeasonal && (questRoomIds !== '')) ? 'room' : null;

    // `hint_txt` is 5 taller than its text with `link_region` 5 under it, and the quest panel grows
    // by both.
    const questTemplate = templates?.[`${QUEST_LIBRARY}/Quest`];
    const hintElement = questTemplate && findTemplateChild(questTemplate.elements, 'hint_txt');
    const hintHeight = useMemo(() => {
        if (!hintElement) return 0;

        // As in Flash, the window's `int` height truncates the exact `textHeight`.
        return Math.trunc((measureTemplateText(hintElement, hint, hintElement.width)?.textHeight ?? 0) + SPACING);
    }, [ hintElement, hint ]);
    const linkElement = questTemplate && findTemplateChild(questTemplate.elements, 'link_region');
    const linkExtra = link && linkElement ? SPACING + linkElement.height : 0;
    const questExtraHeight = hintHeight + linkExtra;

    if (!templates || !questTemplate || !hintElement) return null;

    const linkY = hintElement.y + hintHeight + SPACING;

    const onLink = () => {
        if (link === 'catalog') showWindow('catalog', quest.catalogPageName ? { pageName: quest.catalogPageName } : undefined);
        else if (link === 'navigator') searchNavigator(send, t(`${questKey(quest)}.searchtag`, '') || t(`${campaignKey(quest)}.searchtag`, ''));
        else if (link === 'room') {
            const roomId = randomQuestRoomId(questRoomIds);

            if (roomId > 0) goToRoom(send, roomId);
        }
    };

    const context: EntryContext = {
        templates,
        config,
        t,
        now,
        onAccept: () => acceptQuestFromDetails(send, quest),
        onCancel: id => rejectQuest(send, id),
        questExtraHeight,
        questBindings: {
            hint_txt: { visible: true, htmlText: hint, onLink: openWebPage },
            link_region: { visible: !!link, onPointerTap: onLink },
            link_catalog: { visible: link === 'catalog' },
            link_navigator: { visible: link === 'navigator' },
            link_room: { visible: link === 'room' },
        },
        arrangeQuestExtra: (windows: TemplateWindows) => {
            windows.find('hint_txt')?.setHeight(hintHeight);
            windows.find('link_region')?.setY(linkY);
        },
    };

    return (
        <TemplateWindow
            id={`${QUEST_LIBRARY}/QuestDetails`}
            frame={frame}
            width={WINDOW_WIDTH}
            height={questTemplate.height + questExtraHeight + FRAME_EXTRA_HEIGHT}
            bindings={{
                '': { added: [ questEntry(quest, 0, context) ] },
            }}
            arrange={(windows) => {
                const entry = windows.find('entry_container');

                entry?.setX(ENTRY_POS);
                entry?.setY(ENTRY_POS);
            }}
        />
    );
};
