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
