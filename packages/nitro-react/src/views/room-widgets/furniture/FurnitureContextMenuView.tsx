import { ContextMenuEnum, ISimpleRoomObjectData } from '@nitrodevco/nitro-api';

import { sendUseFurniture } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useRoom } from '#base/context/room';
import { useTranslation } from '#base/context/system';
import { useOwnUserId } from '#base/context/user';
import { useRoomFurnitureData } from '#base/hooks';

import { FurnitureMenuBubble } from './FurnitureMenuBubble';

/**
 * The little menu a selected piece of furniture puts over itself (`generic_usable_menu`). The other
 * use menus are the same window with their own captions, hence one view. As in Flash, a locked
 * friend furni (`DUMMY`), the effect box and the mystery trophy get no menu: they open their own
 * dialogs on use.
 */
export interface FurnitureContextMenuViewProps {
    objectData: ISimpleRoomObjectData;
    /** The `ContextMenuEnum` value the object's logic offers. */
    menu: string;
    onClose: () => void;
}

export const FurnitureContextMenuView = ({ objectData, menu, onClose }: FurnitureContextMenuViewProps) => {
    const { objectId, category } = objectData;
    const furnitureData = useRoomFurnitureData(objectId, category);
    const ownUserId = useOwnUserId();
    const t = useTranslation();
    const { send } = useWebSocketContext();
    const room = useRoom();

    if (!furnitureData) return null;

    const isOwner = furnitureData.ownerId === ownUserId;

    let title: string;
    let caption: string;
    // The room engine has the object's logic use it (`useObject`), so binding clothing furni asks
    // for its confirmation dialog instead of sending a plain use.
    let viaLogic = false;

    switch (menu) {
        case ContextMenuEnum.MONSTERPLANT_SEED:
            // Flash gates this one on ownership: someone else's seed offers you nothing.
            if (!isOwner) return null;

            title = t('furni.mnstr_seed.name');
            caption = t('widget.monsterplant_seed.button.use');
            // The dialog the seed's logic asks for on use; planting is only sent from its confirm.
            viaLogic = true;
            break;
        case ContextMenuEnum.FRIEND_FURNITURE:
            title = t('friendfurni.context.title');
            caption = t('friendfurni.context.use');
            break;
        case ContextMenuEnum.MYSTERY_BOX:
            title = t('mysterybox.context.title');
            caption = t(isOwner ? 'mysterybox.context.owner.use' : 'mysterybox.context.other.use');
            break;
        case ContextMenuEnum.RANDOM_TELEPORT:
            // `random_teleport_menu` names its own caption.
            title = t('furni.random_teleport.name');
            caption = t('widget.random_teleport.button.use');
            viaLogic = true;
            break;
        case ContextMenuEnum.PURCHASABLE_CLOTHING:
        case ContextMenuEnum.GENERIC_USABLE:
            // Always captioned `${furni.generic_usable.name}`, as in Flash.
            title = t('furni.generic_usable.name');
            caption = t('widget.generic_usable.button.use');
            viaLogic = true;
            break;
        default:
            return null;
    }

    const useFurniture = () => {
        if (viaLogic) room?.getRoomObject(objectId, category)?.logic?.useObject();
        else sendUseFurniture(send, objectId, 0);

        onClose();
    };

    return (
        <FurnitureMenuBubble
            title={title}
            buttons={[ { key: 'use', label: caption, onPointerTap: useFurniture } ]}
            menu="generic_usable_menu"
        />
    );
};
