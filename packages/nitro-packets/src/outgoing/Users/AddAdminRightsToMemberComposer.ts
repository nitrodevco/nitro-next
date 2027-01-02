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
