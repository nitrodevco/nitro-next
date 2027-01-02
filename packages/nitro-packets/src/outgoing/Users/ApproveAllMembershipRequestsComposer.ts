import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type ApproveAllMembershipRequestsComposerType = {
    groupId: number;
};

export class ApproveAllMembershipRequestsComposer implements IOutgoingPacket<ApproveAllMembershipRequestsComposerType> {
    public constructor(private params: ApproveAllMembershipRequestsComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.groupId,
        ];
    }
}
