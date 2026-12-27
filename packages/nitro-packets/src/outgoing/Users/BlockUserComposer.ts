// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type BlockUserComposerType = {
    userId: number;
};

export class BlockUserComposer implements IOutgoingPacket<BlockUserComposerType> {
    public constructor(private params: BlockUserComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [ this.params.userId ];
    }
}
