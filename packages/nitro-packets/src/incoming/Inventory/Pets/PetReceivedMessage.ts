// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { IPetData, PetDataParser } from '../../Data/PetDataParser';

/** Whether the pet was bought as a gift, then the pet. */
export type PetReceivedMessageType = {
    boughtAsGift: boolean;
    pet: IPetData;
};

export class PetReceivedMessage implements IIncomingPacket<PetReceivedMessageType> {
    public parse(wrapper: IMessageDataWrapper): PetReceivedMessageType {
        return {
            boughtAsGift: wrapper.readBoolean(),
            pet: PetDataParser(wrapper),
        };
    }
}
