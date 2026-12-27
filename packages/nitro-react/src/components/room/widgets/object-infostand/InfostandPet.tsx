import { ISimpleRoomObjectData, PetType, RoomControllerLevelEnum, RoomObjectCategoryEnum, RoomObjectOperationType } from '@nitrodevco/nitro-api';
import { GetPetInfoComposer, PetSelectedComposer, RemovePetFromFlatComposer, RespectPetComposer } from '@nitrodevco/nitro-packets';
import { useEffect } from 'react';

import { useWebSocketContext } from '#base/context/communication';
import { useIsRoomOwner, useOwnControllerLevel, useRoomPetInfo, useRoomPetsActions, useRoomPlayTestMode, useRoomUserByObjectId } from '#base/context/room';
import { useConfigBoolean, useWindowActions } from '#base/context/system';
import { useOwnIsAnyRoomController, useOwnUserId, useUserActions, useUserStore } from '#base/context/user';
import { useRoomObjectModify } from '#base/hooks';
import { petTypeFromFigure } from '#base/utils';
import { InfostandPetView } from '#base/views/room-widgets/object-infostand/InfostandPetView';

const UPDATE_INTERVAL_MS = 3000;

/**
 * The pet panel. The room knows a pet's name and figure from the moment it walks in, but nothing
 * else: the rest is asked for when the pet is clicked. Under `petSelect.enabled` the server is first
 * told which pet was selected.
 *
 * The pet is the viewer's own when its owner is them, and removable by its owner, the room owner,
 * any room controller or anyone with rights. A monsterplant can be moved and rotated outside play
 * test mode by anyone with rights, its owner or any room controller.
 *
 * The `rename` button (an own pet, not a monsterplant that can be revived, and no dialog open
 * already) opens the rename dialog that `RoomPetRenameWidget` draws; closing the panel takes the
 * dialog down.
 */
export const InfostandPet = ({ objectData, onClose }: { objectData: ISimpleRoomObjectData; onClose: () => void }) => {
    const { objectId } = objectData;
    // The raw room user, not `useRoomUserData`'s avatar shape: only this one carries the
    // pet id and its posture.
    const userData = useRoomUserByObjectId(objectId);
    const petId = userData?.webID ?? 0;
    const info = useRoomPetInfo(petId);
    const petRespectLeft = useUserStore(x => x.petRespectLeft);
    const ownUserId = useOwnUserId();
    const isAnyRoomController = useOwnIsAnyRoomController();
    const isRoomOwner = useIsRoomOwner();
    const controllerLevel = useOwnControllerLevel();
    const playTestMode = useRoomPlayTestMode();
    const { decreasePetRespects } = useUserActions();
    const { showWindow } = useWindowActions();
    const { modifyRoomObject } = useRoomObjectModify();
    const { openPetRename, closePetRename } = useRoomPetsActions();
    const petSelectEnabled = useConfigBoolean('petSelect.enabled');
    const { send } = useWebSocketContext();

    useEffect(() => {
        if (!petId) return;

        if (petSelectEnabled) send(new PetSelectedComposer({ petId }));

        send(new GetPetInfoComposer({ petId }));
    }, [ petId, petSelectEnabled, send ]);

    // Once the pet's info is up it is asked for again every 3 s, so its energy, happiness and
    // respects keep up.
    const hasInfo = !!info;

    useEffect(() => {
        if (!petId || !hasInfo) return;

        const interval = setInterval(() => send(new GetPetInfoComposer({ petId })), UPDATE_INTERVAL_MS);

        return () => clearInterval(interval);
    }, [ petId, hasInfo, send ]);

    // The rename dialog goes with the panel it was opened from.
    useEffect(() => closePetRename, [ petId, closePetRename ]);

    if (!userData) return null;

    const isOwnPet = !!info && (info.ownerId === ownUserId);
    const hasRights = controllerLevel >= RoomControllerLevelEnum.Guest;

    return (
        <InfostandPetView
            objectData={objectData}
            info={info}
            figure={userData.figure}
            posture={userData.petPosture}
            name={userData.name}
            respectLeft={petRespectLeft}
            isOwnPet={isOwnPet}
            canRemovePet={isOwnPet || isRoomOwner || isAnyRoomController || hasRights}
            canMoveAndRotate={!playTestMode && (hasRights || isOwnPet || isAnyRoomController)}
            onRespect={() => {
                send(new RespectPetComposer({ petId }));
                // The server only answers a respect that failed, so the count is spent here.
                decreasePetRespects();
            }}
            onPickUp={() => send(new RemovePetFromFlatComposer({ petId }))}
            onBuyFood={() => showWindow('catalog', { pageName: 'pet_accessories' })}
            onTrain={() => showWindow('pet_training', { petId, objectId })}
            // A treat is a respect that spends none of the viewer's.
            onTreat={() => send(new RespectPetComposer({ petId }))}
            onMove={() => modifyRoomObject(objectId, RoomObjectCategoryEnum.Unit, RoomObjectOperationType.OBJECT_MOVE)}
            onRotate={() => modifyRoomObject(objectId, RoomObjectCategoryEnum.Unit, RoomObjectOperationType.OBJECT_ROTATE_POSITIVE)}
            onRename={() => {
                if (!info || !isOwnPet || ((petTypeFromFigure(userData.figure) === PetType.MONSTERPLANT) && info.canRevive)) return;

                openPetRename(petId, info.name);
            }}
            onClose={onClose}
        />
    );
};
