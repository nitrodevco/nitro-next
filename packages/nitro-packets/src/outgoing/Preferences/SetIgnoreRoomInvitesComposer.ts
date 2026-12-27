// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type SetIgnoreRoomInvitesComposerType = {
    roomInvitesIgnored: boolean;
};

export class SetIgnoreRoomInvitesComposer implements IOutgoingPacket<SetIgnoreRoomInvitesComposerType> {
    public constructor(private params: SetIgnoreRoomInvitesComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.roomInvitesIgnored,
        ];
    }
}
