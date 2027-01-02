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
