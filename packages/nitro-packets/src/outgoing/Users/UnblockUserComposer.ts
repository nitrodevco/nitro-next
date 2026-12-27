// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type UnblockUserComposerType = {
    userId: number;
};

export class UnblockUserComposer implements IOutgoingPacket<UnblockUserComposerType> {
    public constructor(private params: UnblockUserComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [ this.params.userId ];
    }
}
