// Body filled by hand from build 116's parser - the generator has no preserve step, so re-apply after a regeneration.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/**
 * Build 116's `UnknownMessageEvent_d6ead1`, the answer to `GetPetRetirementPriceComposer`: what
 * sending a pet to retirement costs, in credits (`PetsModel.unk_de7231`). 0 is free.
 */
export type PetRetirementPriceMessageType = {
    credits: number;
};

export class PetRetirementPriceMessage implements IIncomingPacket<PetRetirementPriceMessageType> {
    public parse(wrapper: IMessageDataWrapper): PetRetirementPriceMessageType {
        return {
            credits: wrapper.readInt(),
        };
    }
}
