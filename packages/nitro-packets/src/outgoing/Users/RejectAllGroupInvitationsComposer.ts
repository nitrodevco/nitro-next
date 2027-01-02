import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/** Rejects every pending invitation. The header is the port's own (7763). */
export type RejectAllGroupInvitationsComposerType = object;

export class RejectAllGroupInvitationsComposer implements IOutgoingPacket<RejectAllGroupInvitationsComposerType> {
    public compose(): (number | string | boolean)[] {
        return [];
    }
}
