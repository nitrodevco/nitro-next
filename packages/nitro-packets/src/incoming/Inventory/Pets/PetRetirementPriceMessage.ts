import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/** The answer to `GetPetRetirementPriceComposer`: what retiring a pet costs, in credits. 0 is free. */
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
