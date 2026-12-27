// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type CancelPetBreedingComposerType = {
    nestId: number;
};

/** Calls the pets back out of a breeding nest. */
export class CancelPetBreedingComposer implements IOutgoingPacket<CancelPetBreedingComposerType> {
    public constructor(private params: CancelPetBreedingComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.nestId,
        ];
    }
}
