// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type BlockListInitComposerType = object;

export class BlockListInitComposer implements IOutgoingPacket<BlockListInitComposerType> {
    public constructor(private params: BlockListInitComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [

        ];
    }
}
