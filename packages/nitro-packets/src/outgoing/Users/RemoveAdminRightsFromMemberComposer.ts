// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type RemoveAdminRightsFromMemberComposerType = {
    groupId: number;
    userId: number;
};

export class RemoveAdminRightsFromMemberComposer implements IOutgoingPacket<RemoveAdminRightsFromMemberComposerType> {
    public constructor(private params: RemoveAdminRightsFromMemberComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.groupId,
            this.params.userId,
        ];
    }
}
