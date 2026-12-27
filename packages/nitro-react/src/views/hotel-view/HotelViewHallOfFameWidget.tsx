/**
 * The community goal competition's ten leaders side by side (`CommunityGoalHallOfFameWidget`), hidden
 * until they arrive.
 *
 * Its variables come from the bottom slot's schedule, wherever the widget is. Flash keeps the entries
 * it first built when a later code names other offsets; here the list follows the current code.
 */
import { AvatarGenderType } from '@nitrodevco/nitro-api';
import { useState } from 'react';

import { goToHallOfFameRoom, openProfile } from '#base/commands';
import { AvatarImage } from '#base/components/AvatarImage';
import { useWebSocketContext } from '#base/context/communication';
import {
    HALL_OF_FAME_AVATAR_DIRECTIONS,
    HALL_OF_FAME_ENTRY_COUNT,
    HALL_OF_FAME_ENTRY_TOP,
    HALL_OF_FAME_POPUP_BOTTOM,
    hallOfFameLayout,
    hallOfFameSchedule,
    useConfigData,
    useSystemStore,
} from '#base/context/system';
import { TemplateItem, TemplateWindow, useTemplateLibrary } from '#base/theme';
import { configReader } from '#base/utils';

import { HOTEL_VIEW_LIBRARY, hotelViewTemplate, hotelViewTemplateId } from './hotelViewTemplate';

export const HotelViewHallOfFameWidget = () => {
    const config = useConfigData();
    const { send } = useWebSocketContext();
    const templates = useTemplateLibrary(HOTEL_VIEW_LIBRARY);
    const hallOfFame = useSystemStore(x => x.hotelViewHallOfFame);
    const code = useSystemStore(x => x.hotelViewTimingCodes[hallOfFameSchedule(config)]);
    const [ hovered, setHovered ] = useState<number | undefined>(undefined);
    const entryTemplate = hotelViewTemplate(templates, 'user_entry');
    const popupTemplate = hotelViewTemplate(templates, 'competition_user_popup');
    const users = hallOfFame?.hof ?? [];
    // The leader under the pointer, else the first.
    const shown = ((hovered !== undefined) && users[hovered]) ? hovered : 0;
    const leader = users[shown];
    const added: TemplateItem[] = [];

    if (hallOfFame && entryTemplate && popupTemplate) {
        const { startOffset, offsetsY, widths } = hallOfFameLayout(config, code);
        // Read as a boolean, so a hotel's "1" shows the link too.
        const hasExtraLink = configReader(config).configBoolean('landing.view.communitygoalhof.hasroomlink');
        const entryWidth = (index: number) => ((widths.length > index) ? widths[index] : entryTemplate.width);
        const entryX: number[] = [];

        for (let index = 0, x = startOffset; index < HALL_OF_FAME_ENTRY_COUNT; index++) {
            entryX.push(x);
            x += entryWidth(index);
        }

        for (let index = 0; index < HALL_OF_FAME_ENTRY_COUNT; index++) {
            const user = users[index];
            const offsetY = offsetsY[index] ?? 0;
            const hover = { onPointerOver: () => setHovered(index), onPointerOut: () => setHovered(undefined) };

            added.push({
                key: `entry_${index}`,
                from: entryTemplate,
                bindings: {
                    '': { visible: !!user, onPointerTap: () => user && openProfile(send, user.userId), ...hover },
                    avatar_image_widget: {
                        children: user
                            ? (
                                    <AvatarImage
                                        figure={user.figure}
                                        gender={AvatarGenderType.Male}
                                        direction={HALL_OF_FAME_AVATAR_DIRECTIONS[index]}
                                    />
                                )
                            : null,
                    },
                    extra_link_region: {
                        visible: hasExtraLink,
                        // The link takes the click, so the entry never sees it.
                        onPointerTap: (event) => {
                            event.stopPropagation();

                            if (user) goToHallOfFameRoom(send, hallOfFame.goalCode, user.userId);
                        },
                        ...hover,
                    },
                },
                arrange: ({ root, find }) => {
                    const entry = root();
                    const link = find('extra_link_region');

                    if (!entry) return;

                    entry.setY(entry.y + offsetY + HALL_OF_FAME_ENTRY_TOP);

                    if (offsetY < 0) entry.setHeight(entry.height - offsetY);

                    link?.setY(link.y - offsetY);
                    entry.setX(entryX[index]);
                    entry.setWidth(entryWidth(index));
                },
            });
        }

        if (leader) {
            added.push({
                key: 'popup',
                from: popupTemplate,
                bindings: {
                    user_name_txt: { caption: leader.userName },
                    score_txt: { caption: '${landing.view.competition.hof.points}' },
                    rank_desc_txt: { caption: `\${landing.view.competition.hof.${hallOfFame.goalCode}.rankdesc.leader}` },
                },
                arrange: ({ root }) => {
                    const popup = root();

                    if (!popup) return;

                    popup.setY(Math.max(0, HALL_OF_FAME_POPUP_BOTTOM - popup.height));
                    popup.setX(entryX[shown] + Math.trunc((entryWidth(shown) - popup.width) / 2));
                },
            });
        }
    }

    return (
        <TemplateWindow
            id={hotelViewTemplateId('user_list')}
            bindings={{ '': { visible: !!hallOfFame, added } }}
            parameters={leader ? { 'landing.view.competition.hof.points': { points: String(leader.currentScore) } } : undefined}
        />
    );
};
