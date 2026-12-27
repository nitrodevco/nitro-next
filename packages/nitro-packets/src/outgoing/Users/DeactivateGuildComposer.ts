// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type DeactivateGuildComposerType = {
    groupId: number;
};

/** Deletes the group. */
export class DeactivateGuildComposer implements IOutgoingPacket<DeactivateGuildComposerType> {
    public constructor(private params: DeactivateGuildComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.groupId,
        ];
    }
}
