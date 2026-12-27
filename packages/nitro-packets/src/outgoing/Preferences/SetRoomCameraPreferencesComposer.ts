// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type SetRoomCameraPreferencesComposerType = {
    /** The "disable room camera follow" checkbox. */
    cameraFollowDisabled: boolean;
};

export class SetRoomCameraPreferencesComposer implements IOutgoingPacket<SetRoomCameraPreferencesComposerType> {
    public constructor(private params: SetRoomCameraPreferencesComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.cameraFollowDisabled,
        ];
    }
}
