// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type UpdateGuildIdentityComposerType = {
    groupId: number;
    groupName: string;
    groupDescription: string;
};

export class UpdateGuildIdentityComposer implements IOutgoingPacket<UpdateGuildIdentityComposerType> {
    public constructor(private params: UpdateGuildIdentityComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.groupId,
            this.params.groupName,
            this.params.groupDescription,
        ];
    }
}
