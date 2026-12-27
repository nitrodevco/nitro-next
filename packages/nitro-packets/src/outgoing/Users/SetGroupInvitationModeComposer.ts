// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/** Sets who may invite the user to groups. The header is the port's own (7765). */
export type SetGroupInvitationModeComposerType = {
    /** 0 to 2, the settings window's order. */
    mode: number;
};

export class SetGroupInvitationModeComposer implements IOutgoingPacket<SetGroupInvitationModeComposerType> {
    public constructor(private params: SetGroupInvitationModeComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.mode,
        ];
    }
}
