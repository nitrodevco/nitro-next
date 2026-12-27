// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/** Accepts or rejects an invitation to a group. The header is the port's own (7761). */
export type RespondGroupInvitationComposerType = {
    invitationId: number;
    /** 0 accepts, 1 rejects. */
    response: number;
};

export class RespondGroupInvitationComposer implements IOutgoingPacket<RespondGroupInvitationComposerType> {
    public constructor(private params: RespondGroupInvitationComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.invitationId,
            this.params.response,
        ];
    }
}
