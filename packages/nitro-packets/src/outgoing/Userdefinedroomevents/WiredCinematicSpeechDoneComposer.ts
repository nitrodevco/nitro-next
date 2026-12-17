// Body filled by hand from build 140's classes - the generator has no preserve step, so re-apply after a regeneration.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/**
 * Build 140's `UnknownClass_f7d470`: a cinematic speech ended.
 * The header is the port's own (7781).
 */
export type WiredCinematicSpeechDoneComposerType = {
    roomId: number;
    speechId: number;
    /** 0 shown to its end, 1 timed out, 2 cancelled. */
    reason: number;
};

export class WiredCinematicSpeechDoneComposer implements IOutgoingPacket<WiredCinematicSpeechDoneComposerType> {
    public constructor(private params: WiredCinematicSpeechDoneComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.roomId,
            this.params.speechId,
            this.params.reason,
        ];
    }
}
