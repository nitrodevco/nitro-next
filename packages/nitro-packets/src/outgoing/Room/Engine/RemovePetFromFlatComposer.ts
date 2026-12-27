// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type RemovePetFromFlatComposerType = {
    petId: number;
};

/** Picks a pet up into the inventory. */
export class RemovePetFromFlatComposer implements IOutgoingPacket<RemovePetFromFlatComposerType> {
    public constructor(private params: RemovePetFromFlatComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.petId,
        ];
    }
}
