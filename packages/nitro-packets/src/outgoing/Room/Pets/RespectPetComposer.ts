// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type RespectPetComposerType = {
    petId: number;
};

export class RespectPetComposer implements IOutgoingPacket<RespectPetComposerType> {
    public constructor(private params: RespectPetComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.petId,
        ];
    }
}
