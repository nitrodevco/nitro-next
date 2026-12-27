// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type GetPetCommandsComposerType = {
    petId: number;
};

/** Answered by `PetCommandsMessage`. */
export class GetPetCommandsComposer implements IOutgoingPacket<GetPetCommandsComposerType> {
    public constructor(private params: GetPetCommandsComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.petId,
        ];
    }
}
