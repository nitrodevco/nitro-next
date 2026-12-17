// Body filled by hand from build 140's classes - the generator has no preserve step, so re-apply after a regeneration.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/**
 * Build 140's `UnknownClass_4df7cc`: rejects every pending invitation.
 * The header is the port's own (7763).
 */
export type RejectAllGroupInvitationsComposerType = object;

export class RejectAllGroupInvitationsComposer implements IOutgoingPacket<RejectAllGroupInvitationsComposerType> {
    public compose(): (number | string | boolean)[] {
        return [];
    }
}
