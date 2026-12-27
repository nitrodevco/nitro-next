// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type UnfavoriteHabbiconComposerType = {
    habbiconId: number;
};

export class UnfavoriteHabbiconComposer implements IOutgoingPacket<UnfavoriteHabbiconComposerType> {
    public constructor(private params: UnfavoriteHabbiconComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.habbiconId,
        ];
    }
}
