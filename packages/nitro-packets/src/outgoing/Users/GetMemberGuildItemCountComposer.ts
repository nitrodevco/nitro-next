// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type GetMemberGuildItemCountComposerType = {
    groupId: number;
    userId: number;
};

/**
 * Asks how much of the member's furniture stands in the base room, so the kick or block confirmation
 * can say so. Flash passes the group first and the member second.
 */
export class GetMemberGuildItemCountComposer implements IOutgoingPacket<GetMemberGuildItemCountComposerType> {
    public constructor(private params: GetMemberGuildItemCountComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.groupId,
            this.params.userId,
        ];
    }
}
