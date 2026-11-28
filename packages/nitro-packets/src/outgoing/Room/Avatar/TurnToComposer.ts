// Body filled by hand from build 116's composer - the generator has no preserve step, so re-apply after a regeneration.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/**
 * Build 116's `UnknownLookToMessageComposer_d60056`, `LookToMessageComposer`'s body under a header of
 * its own: the own avatar turned on purpose by a drag (`RoomDesktop.unk_5d91aa`), to face the tile
 * next to it in the direction it was turned to. `LookToComposer` stays the look at a clicked tile.
 * The header is the port's own (7750), which only a server that has it answers.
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
