// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/**
 * The own avatar turned on purpose by a drag, to face the tile next to it in the direction it was
 * turned to. `LookToComposer` stays the look at a clicked tile; this has the same body under a
 * header of its own. The header is the port's own (7750), which only a server that has it answers.
 */
export type TurnToComposerType = {
    x: number;
    y: number;
};

export class TurnToComposer implements IOutgoingPacket<TurnToComposerType> {
    public constructor(private params: TurnToComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.x,
            this.params.y,
        ];
    }
}
