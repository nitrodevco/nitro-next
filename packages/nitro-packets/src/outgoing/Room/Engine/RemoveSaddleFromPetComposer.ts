// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type RemoveSaddleFromPetComposerType = {
    petId: number;
};

export class RemoveSaddleFromPetComposer implements IOutgoingPacket<RemoveSaddleFromPetComposerType> {
    public constructor(private params: RemoveSaddleFromPetComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.petId,
        ];
    }
}
