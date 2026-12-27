// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type UnblockGroupMemberComposerType = {
    groupId: number;
    userId: number;
};

export class UnblockGroupMemberComposer implements IOutgoingPacket<UnblockGroupMemberComposerType> {
    public constructor(private params: UnblockGroupMemberComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.groupId,
            this.params.userId,
        ];
    }
}
