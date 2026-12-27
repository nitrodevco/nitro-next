// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type ApproveMembershipRequestComposerType = {
    groupId: number;
    userId: number;
};

export class ApproveMembershipRequestComposer implements IOutgoingPacket<ApproveMembershipRequestComposerType> {
    public constructor(private params: ApproveMembershipRequestComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.groupId,
            this.params.userId,
        ];
    }
}
