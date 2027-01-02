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
