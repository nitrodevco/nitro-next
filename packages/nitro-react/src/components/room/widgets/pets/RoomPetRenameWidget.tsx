import { submitPetRename } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useRoomPetsActions, useRoomStore } from '#base/context/room';
import { InfostandPetRenameView } from '#base/views/room-widgets/object-infostand/InfostandPetRenameView';

/**
 * The pet rename dialog of Habbo's build 116 (`UnknownClass_1e4f20`), which the pet infostand's
 * `rename` button opens (`InfoStandWidget.unk_75caf8`, here `InfostandPet`) and the infostand takes
 * down when it closes. It is the desktop's, not the infostand's corner, so it is mounted with the
 * room's widgets. The name is sent by `submitPetRename`; the answer comes through the room's pet
 * handlers.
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
