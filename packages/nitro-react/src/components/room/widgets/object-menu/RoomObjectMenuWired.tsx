/**
 * The menus the room's wired put over a user or a furni (build 140): `AvatarInfoWidget.unk_6b848d` and
 * `FurnitureContextMenuWidget.unk_02dc97`, both on `WiredContextMenuView`. Choosing an option tells the
 * server and closes the menu.
 */
import { ISimpleRoomObjectData, RoomObjectUserType } from '@nitrodevco/nitro-api';

import { selectWiredContextMenuOption } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useRoomUserByObjectId } from '#base/context/room';
import { WiredFurniContextMenu } from '#base/context/wired';
import { useRoomFurnitureData } from '#base/hooks';
import { useRentableBotButtons } from '#base/views/room-widgets/object-menu/useRentableBotButtons';
import { WiredContextMenuView } from '#base/views/room-widgets/object-menu/WiredContextMenuView';
import { WiredUserMenu } from '#base/wired';

type RoomObjectMenuWiredUserProps = {
    menu: WiredUserMenu;
    /** Puts the user's own menu in its place. */
    onNormalMenu: () => void;
    onClose: () => void;
};

/**
 * Over a user, pet or bot. The way to the user's own menu is there when the server allows it and there is
 * such a menu: a plain bot has only its name, and a rentable bot may have nothing on offer.
 */
export const RoomObjectMenuWiredUser = ({ menu, onNormalMenu, onClose }: RoomObjectMenuWiredUserProps) => {
    const { send } = useWebSocketContext();
    const user = useRoomUserByObjectId(menu.index);
    const botButtons = useRentableBotButtons(menu.index);

    if (!user) return null;

    const hasNormalMenu = (user.userType === RoomObjectUserType.RentableBot) ? !!botButtons.length : (user.userType !== RoomObjectUserType.Bot);

    return (
        <WiredContextMenuView
            title={user.name}
            options={menu.options}
            onSelect={(optionId) => {
                selectWiredContextMenuOption(send, true, menu.index, optionId);
                onClose();
            }}
            onNormalMenu={(menu.openMenu && hasNormalMenu) ? onNormalMenu : undefined}
        />
    );
};

type RoomObjectMenuWiredFurniProps = {
    objectData: ISimpleRoomObjectData;
    contextMenu: WiredFurniContextMenu;
    onClose: () => void;
};

export const RoomObjectMenuWiredFurni = ({ objectData, contextMenu, onClose }: RoomObjectMenuWiredFurniProps) => {
    const { send } = useWebSocketContext();
    const furni = useRoomFurnitureData(objectData.objectId, objectData.category);

    if (!furni) return null;

    return (
        <WiredContextMenuView
            title={furni.name}
            options={contextMenu.menu}
            onSelect={(optionId) => {
                selectWiredContextMenuOption(send, false, contextMenu.furniId, optionId);
                onClose();
            }}
        />
    );
};
