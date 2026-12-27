// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type UpdateForumSettingsComposerType = {
    groupId: number;
    readPermissions: number;
    postMessagePermissions: number;
    postThreadPermissions: number;
    moderatePermissions: number;
};

export class UpdateForumSettingsComposer implements IOutgoingPacket<UpdateForumSettingsComposerType> {
    public constructor(private params: UpdateForumSettingsComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.groupId,
            this.params.readPermissions,
            this.params.postMessagePermissions,
            this.params.postThreadPermissions,
            this.params.moderatePermissions,
        ];
    }
}
