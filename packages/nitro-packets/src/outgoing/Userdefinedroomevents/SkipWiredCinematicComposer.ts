// Body filled by hand from build 140's classes - the generator has no preserve step, so re-apply after a regeneration.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/**
 * Build 140's `UnknownClass_f4e42c`: the user skips the camera sequence.
 * The header is the port's own (7780).
 */
export type SkipWiredCinematicComposerType = object;

export class SkipWiredCinematicComposer implements IOutgoingPacket<SkipWiredCinematicComposerType> {
    public compose(): (number | string | boolean)[] {
        return [];
    }
}
