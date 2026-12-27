import { submitPetRename } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useRoomPetsActions, useRoomStore } from '#base/context/room';
import { InfostandPetRenameView } from '#base/views/room-widgets/object-infostand/InfostandPetRenameView';

/**
 * The pet rename dialog, opened by the pet infostand's `rename` button and taken down when the
 * infostand closes. It is the desktop's, not the infostand's corner, so it is mounted with the
 * room's widgets. The answer to the new name comes through the room's pet handlers.
 */
export const RoomPetRenameWidget = () => {
    const rename = useRoomStore(x => x.petRename);
    const { closePetRename } = useRoomPetsActions();
    const { send } = useWebSocketContext();

    if (!rename) return null;

    return (
        <InfostandPetRenameView
            key={rename.petId}
            name={rename.name}
            pending={rename.pending}
            rejections={rename.rejections}
            onSave={text => submitPetRename(send, text)}
            onCancel={closePetRename}
        />
    );
};
