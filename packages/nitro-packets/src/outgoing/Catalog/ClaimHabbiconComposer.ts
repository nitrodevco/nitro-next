// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type ClaimHabbiconComposerType = {
    habbiconId: number;
};

export class ClaimHabbiconComposer implements IOutgoingPacket<ClaimHabbiconComposerType> {
    public constructor(private params: ClaimHabbiconComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.habbiconId,
        ];
    }
}
