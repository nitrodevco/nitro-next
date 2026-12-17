// Body filled by hand from build 140's classes - the generator has no preserve step, so re-apply after a regeneration.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/**
 * Build 140's `UnknownClass_590895`: accepts or rejects an invitation to a group.
 * The header is the port's own (7761).
 */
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
