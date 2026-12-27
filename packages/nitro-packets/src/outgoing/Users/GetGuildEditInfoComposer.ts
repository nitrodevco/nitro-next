// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type GetGuildEditInfoComposerType = {
    groupId: number;
};

/** Opens the management window on an existing group. */
export class GetGuildEditInfoComposer implements IOutgoingPacket<GetGuildEditInfoComposerType> {
    public constructor(private params: GetGuildEditInfoComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.groupId,
        ];
    }
}
