// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type PassCarryItemComposerType = {
    userId: number;
};

export class PassCarryItemComposer implements IOutgoingPacket<PassCarryItemComposerType> {
    public constructor(private params: PassCarryItemComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.userId,
        ];
    }
}
