// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type PetSelectedComposerType = {
    petId: number;
};

export class PetSelectedComposer implements IOutgoingPacket<PetSelectedComposerType> {
    public constructor(private params: PetSelectedComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.petId,
        ];
    }
}
