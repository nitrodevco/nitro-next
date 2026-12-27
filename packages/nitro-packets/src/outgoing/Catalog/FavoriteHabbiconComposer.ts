// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type FavoriteHabbiconComposerType = {
    habbiconId: number;
};

export class FavoriteHabbiconComposer implements IOutgoingPacket<FavoriteHabbiconComposerType> {
    public constructor(private params: FavoriteHabbiconComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.habbiconId,
        ];
    }
}
