import { RoomObjectCategoryEnum, RoomWidgetUpdateRoomObjectEvent } from '@nitrodevco/nitro-api';

import { addFurniChooserItem, closeFurniAreaMenu, closeFurniChooser, hoverChooserRow, isUserChooserDisabled, removeFurniAreaMenuRow, removeFurniChooserItem } from '#base/commands';
import { useRoomStore } from '#base/context/room';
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
 */
export const RoomFurniChooserWidget = () => {
    const items = useRoomStore(x => x.furniChooserItems);
    const areaMenu = useRoomStore(x => x.furniAreaMenu);
    const chooserHighlight = useRoomStore(x => ((x.chooserHighlight?.owner === 'furniChooser') ? x.chooserHighlight : undefined));
    const areaMenuHighlight = useRoomStore(x => ((x.chooserHighlight?.owner === 'furniAreaMenu') ? x.chooserHighlight : undefined));
    const { selectObject } = useRoomObjectSelect();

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
                    onChoose={item => selectObject(item.id, item.category)}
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

                        if ((row.category !== RoomObjectCategoryEnum.Unit) || !isUserChooserDisabled()) selectObject(row.id, row.category);
                    }}
                    highlight={areaMenuHighlight}
                    onHover={row => hoverChooserRow('furniAreaMenu', row ?? undefined)}
                />
            )}
        </>
    );
};
