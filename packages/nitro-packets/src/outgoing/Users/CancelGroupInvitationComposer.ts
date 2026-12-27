// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/** An owner or admin takes back an invitation the group sent. The header is the port's own (7762). */
export type CancelGroupInvitationComposerType = {
    groupId: number;
    invitationId: number;
};

export class CancelGroupInvitationComposer implements IOutgoingPacket<CancelGroupInvitationComposerType> {
    public constructor(private params: CancelGroupInvitationComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.groupId,
            this.params.invitationId,
        ];
    }
}
