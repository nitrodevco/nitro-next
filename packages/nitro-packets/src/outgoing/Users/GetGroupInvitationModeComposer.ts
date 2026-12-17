// Body filled by hand from build 140's classes - the generator has no preserve step, so re-apply after a regeneration.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/**
 * Build 140's `UnknownClass_cbad49`: asks who may invite the user to groups.
 * The header is the port's own (7764).
 */
export type GetGroupInvitationModeComposerType = object;

export class GetGroupInvitationModeComposer implements IOutgoingPacket<GetGroupInvitationModeComposerType> {
    public compose(): (number | string | boolean)[] {
        return [];
    }
}
