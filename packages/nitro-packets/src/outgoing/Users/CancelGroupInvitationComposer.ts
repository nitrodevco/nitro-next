// Body filled by hand from build 140's classes - the generator has no preserve step, so re-apply after a regeneration.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/**
 * Build 140's `UnknownClass_bf4eaa`: an owner or admin takes back an invitation the group sent.
 * The header is the port's own (7762).
 */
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
