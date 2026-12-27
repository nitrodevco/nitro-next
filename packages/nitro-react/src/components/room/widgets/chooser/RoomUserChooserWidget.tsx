import { RoomWidgetUpdateRoomObjectEvent } from '@nitrodevco/nitro-api';

import { closeUserChooser, hoverChooserRow, refreshUserChooser } from '#base/commands';
import { useRoomStore } from '#base/context/room';
import { useRoomEventDispatcher, useRoomObjectSelect } from '#base/hooks';
import { UserChooserView } from '#base/views/room-widgets/chooser/UserChooserView';

/** The list is asked for again this long after someone comes or goes. */
const REFRESH_DELAY_MS = 100;

/**
 * The user chooser (`UsersChooserWidget`, `:chooser`): while it is open, someone coming into the
 * room or leaving it has the whole list built again after `REFRESH_DELAY_MS`, and a chosen row is
 * selected in the room, opening their infostand. The row under the pointer tints that user's avatar
 * in the room.
 */
export const RoomUserChooserWidget = () => {
    const items = useRoomStore(x => x.userChooserItems);
    const highlight = useRoomStore(x => ((x.chooserHighlight?.owner === 'userChooser') ? x.chooserHighlight : undefined));
    const { selectObject } = useRoomObjectSelect();

    // A refresh that lands after the chooser closed does nothing.
    useRoomEventDispatcher<RoomWidgetUpdateRoomObjectEvent>([ RoomWidgetUpdateRoomObjectEvent.USER_ADDED, RoomWidgetUpdateRoomObjectEvent.USER_REMOVED ], () => {
        setTimeout(refreshUserChooser, REFRESH_DELAY_MS);
    }, !!items);

    if (!items) return null;

    return (
        <UserChooserView
            items={items}
            onChoose={item => selectObject(item.id, item.category)}
            onClose={closeUserChooser}
            highlight={highlight}
            onHover={item => hoverChooserRow('userChooser', item ?? undefined)}
        />
    );
};
