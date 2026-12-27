// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type GetForumStatsComposerType = {
    groupId: number;
};

export class GetForumStatsComposer implements IOutgoingPacket<GetForumStatsComposerType> {
    public constructor(private params: GetForumStatsComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.groupId,
        ];
    }
}
