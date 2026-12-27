// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type DiceOffComposerType = {
    objectId: number;
};

/** Turns a rolled dice back to its idle face. */
export class DiceOffComposer implements IOutgoingPacket<DiceOffComposerType> {
    public constructor(private params: DiceOffComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.objectId,
        ];
    }
}
