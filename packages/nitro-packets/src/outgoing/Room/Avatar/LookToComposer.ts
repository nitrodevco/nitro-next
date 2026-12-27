// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/** Turns the own avatar towards a tile: the selected avatar's location, truncated. */
export type LookToComposerType = {
    x: number;
    y: number;
};

export class LookToComposer implements IOutgoingPacket<LookToComposerType> {
    public constructor(private params: LookToComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.x,
            this.params.y,
        ];
    }
}
