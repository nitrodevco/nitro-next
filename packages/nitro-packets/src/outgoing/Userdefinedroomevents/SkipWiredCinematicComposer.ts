// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/** The user skips the camera sequence. The header is the port's own (7780). */
export type SkipWiredCinematicComposerType = object;

export class SkipWiredCinematicComposer implements IOutgoingPacket<SkipWiredCinematicComposerType> {
    public compose(): (number | string | boolean)[] {
        return [];
    }
}
