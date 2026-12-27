// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type ThrowDiceComposerType = {
    objectId: number;
};

/** Rolls a dice; the result comes back as a `DiceValueMessage`. */
export class ThrowDiceComposer implements IOutgoingPacket<ThrowDiceComposerType> {
    public constructor(private params: ThrowDiceComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.objectId,
        ];
    }
}
