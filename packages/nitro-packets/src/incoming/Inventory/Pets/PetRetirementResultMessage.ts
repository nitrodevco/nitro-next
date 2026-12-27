// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/** The answer to `RetirePetComposer`: the pet, and whether it was retired. */
export type PetRetirementResultMessageType = {
    petId: number;
    success: boolean;
};

export class PetRetirementResultMessage implements IIncomingPacket<PetRetirementResultMessageType> {
    public parse(wrapper: IMessageDataWrapper): PetRetirementResultMessageType {
        return {
            petId: wrapper.readInt(),
            success: wrapper.readBoolean(),
        };
    }
}
