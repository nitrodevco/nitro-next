// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type GetHabboGroupDetailsComposerType = {
    groupId: number;
    openDetails: boolean;
};

export class GetHabboGroupDetailsComposer implements IOutgoingPacket<GetHabboGroupDetailsComposerType> {
    public constructor(private params: GetHabboGroupDetailsComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.groupId,
            this.params.openDetails,
        ];
    }
}
