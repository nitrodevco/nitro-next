// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type UnmuteUserComposerType = {
    userId: number;
    roomId: number;
};

export class UnmuteUserComposer implements IOutgoingPacket<UnmuteUserComposerType> {
    public constructor(private params: UnmuteUserComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.userId,
            this.params.roomId,
        ];
    }
}
