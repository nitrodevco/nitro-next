// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type GetHabbiconInfoComposerType = {
    habbiconId: number;
};

export class GetHabbiconInfoComposer implements IOutgoingPacket<GetHabbiconInfoComposerType> {
    public constructor(private params: GetHabbiconInfoComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.habbiconId,
        ];
    }
}
