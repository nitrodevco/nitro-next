// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type GiveSupplementToPetComposerType = {
    petId: number;
    /** 0 water, 1 light. */
    supplementType: number;
};

export class GiveSupplementToPetComposer implements IOutgoingPacket<GiveSupplementToPetComposerType> {
    public constructor(private params: GiveSupplementToPetComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.petId,
            this.params.supplementType,
        ];
    }
}
