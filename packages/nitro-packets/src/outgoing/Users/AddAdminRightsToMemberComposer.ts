// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type AddAdminRightsToMemberComposerType = {
    groupId: number;
    userId: number;
};

export class AddAdminRightsToMemberComposer implements IOutgoingPacket<AddAdminRightsToMemberComposerType> {
    public constructor(private params: AddAdminRightsToMemberComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.groupId,
            this.params.userId,
        ];
    }
}
