// Body filled by hand from build 116's parser - the generator has no preserve step, so re-apply after a regeneration.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/**
 * Build 116's `UnknownMessageEvent_b69122`, the answer to `RetirePetComposer`: the pet, and whether
 * it was retired (`PetsModel.unk_75a0db`).
 */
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
