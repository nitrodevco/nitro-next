// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type RejectMembershipRequestComposerType = {
    groupId: number;
    userId: number;
};

/** Rejects a pending request; a member is kicked instead. */
export class RejectMembershipRequestComposer implements IOutgoingPacket<RejectMembershipRequestComposerType> {
    public constructor(private params: RejectMembershipRequestComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.groupId,
            this.params.userId,
        ];
    }
}
