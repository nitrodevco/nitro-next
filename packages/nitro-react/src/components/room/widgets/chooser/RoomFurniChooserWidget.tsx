import { RoomObjectCategoryEnum, RoomWidgetUpdateRoomObjectEvent } from '@nitrodevco/nitro-api';
import { useEffect, useState } from 'react';

import { addFurniChooserItem, closeFurniAreaMenu, closeFurniChooser, hoverChooserRow, isUserChooserDisabled, removeFurniAreaMenuRow, removeFurniChooserItem } from '#base/commands';
import { useRoom, useRoomStore } from '#base/context/room';
import { useRoomEventDispatcher, useRoomObjectSelect } from '#base/hooks';
import { FurniAreaMenuView } from '#base/views/room-widgets/chooser/FurniAreaMenuView';
import { FurniChooserView } from '#base/views/room-widgets/chooser/FurniChooserView';

/**
 * The furni chooser - Flash's `FurniChooserWidget` (`:furni`, `roomChatCommands`): while it is
 * open, a furni that comes into the room joins its list and one that leaves it goes
 * (`onUpdateFurniChooser`), and a chosen row is selected in the room
 * (`FurniChooserWidgetHandler` `RWROM_SELECT_OBJECT`), opening its infostand.
 *
 * Build 116's widget holds the furni area menu as well (`unk_89b029`, `_furniView3`), which a right
 * click on the room opens (`openFurniAreaMenu`): a furni that leaves the room drops its row there
 * too, and a row's click closes the menu - unless `overlapping.furni.selector.closeafterclick.desktop.enabled`
 * was set off as it opened - and then selects that furni as a chooser row does (`UnknownClass_2b0901.open`).
 * Build 128 lists the users, pets and bots there too: one that leaves the room drops its row
 * (`_furniView32` on `RWROUE_USER_REMOVED`), and a unit's row selects nothing while the room has the
 * user chooser off for this user (`isChooserDisabled`), though its click still closes the menu.
 * Since build 135 the row under the pointer, in either, tints its object in the room (`hoverChooserRow`).
 * Since build 140 the chosen furni is lightened until something else is selected, nothing is, or it
 * leaves the room (`useChosenHighlight`) - closing the chooser leaves it.
 */
interface ChosenObject {
    id: number;
    category: RoomObjectCategoryEnum;
}

/**
 * Build 140's `FurniChooserWidget.choose`, `onSelectionChanged` and `clearHighlight`: the object last
 * chosen carries the chosen look while it stays the selected one. Returns what marks a new one.
 */
const useChosenHighlight = () => {
    const room = useRoom();
    const [ chosen, setChosen ] = useState<ChosenObject | undefined>(undefined);

    useEffect(() => {
        if (!room || !chosen) return;

        room.objectHighLighter.highlightChosenObject(chosen.id, chosen.category);

        return () => room.objectHighLighter.unhighlightChosenObject(chosen.id, chosen.category);
    }, [ room, chosen ]);

    // The room is another: its objects share their numbers with the last one's.
    useEffect(() => () => setChosen(undefined), [ room ]);

    const clearUnless = (id: number, category: RoomObjectCategoryEnum) => setChosen(current => ((current?.id === id) && (current.category === category)) ? current : undefined);

    useRoomEventDispatcher<RoomWidgetUpdateRoomObjectEvent>(RoomWidgetUpdateRoomObjectEvent.OBJECT_SELECTED, event => clearUnless(event.objectId, event.category), !!chosen);
    useRoomEventDispatcher(RoomWidgetUpdateRoomObjectEvent.OBJECT_DESELECTED, () => setChosen(undefined), !!chosen);
    useRoomEventDispatcher<RoomWidgetUpdateRoomObjectEvent>(RoomWidgetUpdateRoomObjectEvent.FURNI_REMOVED, event => setChosen(current => ((current?.id === event.objectId) && (current.category === event.category)) ? undefined : current), !!chosen);

    return (id: number, category: RoomObjectCategoryEnum) => setChosen(current => ((current?.id === id) && (current.category === category)) ? current : { id, category });
};

export const RoomFurniChooserWidget = () => {
    const items = useRoomStore(x => x.furniChooserItems);
    const areaMenu = useRoomStore(x => x.furniAreaMenu);
    const chooserHighlight = useRoomStore(x => ((x.chooserHighlight?.owner === 'furniChooser') ? x.chooserHighlight : undefined));
    const areaMenuHighlight = useRoomStore(x => ((x.chooserHighlight?.owner === 'furniAreaMenu') ? x.chooserHighlight : undefined));
    const { selectObject } = useRoomObjectSelect();
    const highlightChosen = useChosenHighlight();

    /** `choose`: selected in the room, then marked. */
    const choose = (id: number, category: RoomObjectCategoryEnum) => {
        selectObject(id, category);
        highlightChosen(id, category);
    };

    useRoomEventDispatcher<RoomWidgetUpdateRoomObjectEvent>(RoomWidgetUpdateRoomObjectEvent.FURNI_ADDED, event => addFurniChooserItem(event.objectId, event.category), !!items);
    useRoomEventDispatcher<RoomWidgetUpdateRoomObjectEvent>(RoomWidgetUpdateRoomObjectEvent.FURNI_REMOVED, (event) => {
        removeFurniAreaMenuRow(event.objectId, event.category);
        removeFurniChooserItem(event.objectId, event.category);
    }, (!!items || !!areaMenu));
    useRoomEventDispatcher<RoomWidgetUpdateRoomObjectEvent>(RoomWidgetUpdateRoomObjectEvent.USER_REMOVED, event => removeFurniAreaMenuRow(event.objectId, event.category), !!areaMenu);

    return (
        <>
            {items && (
                <FurniChooserView
                    items={items}
                    onChoose={item => choose(item.id, item.category)}
                    onClose={closeFurniChooser}
                    highlight={chooserHighlight}
                    onHover={item => hoverChooserRow('furniChooser', item ?? undefined)}
                />
            )}
            {areaMenu && (
                <FurniAreaMenuView
                    rows={areaMenu.rows}
                    x={areaMenu.x}
                    y={areaMenu.y}
                    onChoose={(row) => {
                        if (areaMenu.closeAfterClick) closeFurniAreaMenu();

                        if ((row.category !== RoomObjectCategoryEnum.Unit) || !isUserChooserDisabled()) choose(row.id, row.category);
                    }}
                    highlight={areaMenuHighlight}
                    onHover={row => hoverChooserRow('furniAreaMenu', row ?? undefined)}
                />
            )}
        </>
    );
};
