import { RoomControllerLevelEnum, RoomObjectCategoryEnum, RoomObjectFurnitureActionEvent, RoomObjectOperationType } from '@nitrodevco/nitro-api';
import { DiceOffComposer, EnterOneWayDoorComposer, GetItemDataComposer, GetNowPlayingComposer, RedeemNftLootBoxComposer, SpinWheelOfFortuneComposer, ThrowDiceComposer } from '@nitrodevco/nitro-packets';

import { useWebSocketContext } from '#base/context/communication';
import { RoomMusicMachineKind, useOwnControllerLevel, useRoom, useRoomMouseActions, useRoomSelectedObject, useRoomSoundActions } from '#base/context/room';
import { useTranslation, useWindowActions } from '#base/context/system';

/**
 * What a furniture logic asks the client to do: the dice, wheel of fortune, one-way door and post-it
 * packets, sound machines and jukeboxes announcing themselves so the room knows what is playing, the
 * NFT reward box's confirmation and the pointer cursor.
 */
export const useRoomFurnitureActionHandler = () => {
    const room = useRoom();
    const controllerLevel = useOwnControllerLevel();
    const selectedObject = useRoomSelectedObject();
    const { addCursorOwner, removeCursorOwner } = useRoomMouseActions();
    const { addMusicMachine, setMusicMachinePlaying, removeMusicMachine } = useRoomSoundActions();
    const { showConfirm } = useWindowActions();
    const t = useTranslation();
    const { send } = useWebSocketContext();

    /** As in Flash, a machine only being carried across the room, not placed yet, is ignored. */
    const isBeingPlaced = (objectId: number, category: RoomObjectCategoryEnum) =>
        !!selectedObject && (selectedObject.objectId === objectId) && (selectedObject.category === category) && (selectedObject.operation === RoomObjectOperationType.OBJECT_PLACE);

    const handleMusicEvent = (event: RoomObjectFurnitureActionEvent, category: RoomObjectCategoryEnum, kind: RoomMusicMachineKind) => {
        if (isBeingPlaced(event.objectId, category)) return;

        switch (event.type) {
            // Every jukebox asks what is playing.
            case RoomObjectFurnitureActionEvent.JUKEBOX_INIT:
            case RoomObjectFurnitureActionEvent.SOUND_MACHINE_INIT:
                addMusicMachine(event.objectId, kind);

                if (kind === 'jukebox') send(new GetNowPlayingComposer({}));

                return;
            // A sound machine switched on takes over the room's sound machine controller, which asks
            // for its list itself; a jukebox asks for nothing.
            case RoomObjectFurnitureActionEvent.JUKEBOX_START:
            case RoomObjectFurnitureActionEvent.SOUND_MACHINE_START:
                setMusicMachinePlaying(event.objectId, true);

                return;
            case RoomObjectFurnitureActionEvent.JUKEBOX_MACHINE_STOP:
            case RoomObjectFurnitureActionEvent.SOUND_MACHINE_STOP:
                setMusicMachinePlaying(event.objectId, false);

                return;
            case RoomObjectFurnitureActionEvent.JUKEBOX_DISPOSE:
            case RoomObjectFurnitureActionEvent.SOUND_MACHINE_DISPOSE:
                removeMusicMachine(event.objectId);
        }
    };

    const handleFurnitureActionEvent = (event: RoomObjectFurnitureActionEvent) => {
        if (!room) return;

        const category = room.getRoomObjectCategoryForType(event.objectType);

        switch (event.type) {
            case RoomObjectFurnitureActionEvent.DICE_ACTIVATE:
                send(new ThrowDiceComposer({ objectId: event.objectId }));
                return;
            case RoomObjectFurnitureActionEvent.DICE_OFF:
                send(new DiceOffComposer({ objectId: event.objectId }));
                return;
            case RoomObjectFurnitureActionEvent.USE_HABBOWHEEL:
                send(new SpinWheelOfFortuneComposer({ objectId: event.objectId }));
                return;
            case RoomObjectFurnitureActionEvent.ENTER_ONEWAYDOOR:
                send(new EnterOneWayDoorComposer({ objectId: event.objectId }));
                return;
            // Using a post-it opens nothing by itself: the item data that comes back is what raises
            // the widget.
            case RoomObjectFurnitureActionEvent.STICKIE:
                send(new GetItemDataComposer({ objectId: event.objectId }));
                return;
            // The box's contents come back as `RedeemNftLootBoxStateMessage`.
            case RoomObjectFurnitureActionEvent.NFT_REWARD_BOX: {
                const objectId = event.objectId;

                showConfirm(t('collectibles.reward_box.confirm_title'), t('collectibles.reward_box.confirm_description'), () => send(new RedeemNftLootBoxComposer({ objectId })));
                return;
            }
            case RoomObjectFurnitureActionEvent.SOUND_MACHINE_INIT:
            case RoomObjectFurnitureActionEvent.SOUND_MACHINE_START:
            case RoomObjectFurnitureActionEvent.SOUND_MACHINE_STOP:
            case RoomObjectFurnitureActionEvent.SOUND_MACHINE_DISPOSE:
                handleMusicEvent(event, category, 'sound_machine');
                return;
            case RoomObjectFurnitureActionEvent.JUKEBOX_INIT:
            case RoomObjectFurnitureActionEvent.JUKEBOX_START:
            case RoomObjectFurnitureActionEvent.JUKEBOX_MACHINE_STOP:
            case RoomObjectFurnitureActionEvent.JUKEBOX_DISPOSE:
                handleMusicEvent(event, category, 'jukebox');
                return;
            case RoomObjectFurnitureActionEvent.MOUSE_ARROW:
                removeCursorOwner(event.objectId, category);
                return;
            // Furniture shows the hand only to someone who may use it; avatars always do.
            case RoomObjectFurnitureActionEvent.MOUSE_BUTTON:
                if (((category !== RoomObjectCategoryEnum.Floor) && (category !== RoomObjectCategoryEnum.Wall)) || (controllerLevel >= RoomControllerLevelEnum.Guest)) addCursorOwner(event.objectId, category);
        }
    };

    return { handleFurnitureActionEvent };
};
