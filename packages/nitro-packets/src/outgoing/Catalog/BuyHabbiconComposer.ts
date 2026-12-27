// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type BuyHabbiconComposerType = {
    habbiconId: number;
};

export class BuyHabbiconComposer implements IOutgoingPacket<BuyHabbiconComposerType> {
    public constructor(private params: BuyHabbiconComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.habbiconId,
        ];
    }
}
