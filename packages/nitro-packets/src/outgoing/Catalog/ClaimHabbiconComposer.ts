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
