import { useEffect, useState } from 'react';

import { forwardToModeratedRoom, requestRoomVisits } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { moderationFrame, moderationWindowKey, useModerationActions, useModerationStore } from '#base/context/moderation';
import { findTemplateChild, TemplateItem, TemplateWindow, useTemplate } from '#base/theme';
import { twoDigits } from '#base/utils';

const TEMPLATE = 'habbo-moderation-com/roomvisits_frame_xml';

/** Alternating row colours, the first row the shaded one. */
const ROW_COLORS = [ 0xFFA2D6EA, 0xFFFFFFFF ];

/**
 * The window of a player's room visits (`RoomVisitsCtrl`, `roomvisits_frame`), shown once the visits
 * come.
 */
export const ModRoomVisitsView = ({ userId }: { userId: number }) => {
    const { send } = useWebSocketContext();
    const visits = useModerationStore(x => x.roomVisits[userId]);
    const { showWindow, closeWindow } = useModerationActions();
    const template = useTemplate(TEMPLATE);
    const key = moderationWindowKey({ kind: 'roomVisits', userId });
    const [ frame ] = useState(() => moderationFrame(key, () => closeWindow({ kind: 'roomVisits', userId })));

    useEffect(() => {
        requestRoomVisits(send, userId);
    }, [ send, userId ]);

    const row = template && findTemplateChild(template.elements, 'visitrow');

    if (!visits || !row) return null;

    const items: TemplateItem[] = visits.rooms.map((room, index) => {
        const color = ROW_COLORS[index % 2];

        return {
            key: `v${index}`,
            from: row,
            bindings: {
                '': { color },
                room_name_txt: { caption: room.roomName, color, onPointerTap: () => showWindow({ kind: 'roomTool', roomId: room.roomId }, key) },
                time_txt: { caption: `${twoDigits(room.enterHour)}:${twoDigits(room.enterMinute)}` },
                view_room_txt: { color, onPointerTap: () => forwardToModeratedRoom(send, room.roomId) },
            },
        };
    });

    return (
        <TemplateWindow
            id={TEMPLATE}
            frame={frame}
            bindings={{
                '': { caption: `Room visits: ${visits.userName}` },
                visits_list: { items },
            }}
        />
    );
};
