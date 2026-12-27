// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/** The answer to `RenamePetComposer`: the pet, and whether it took the name. */
export type PetRenameResultMessageType = {
    petId: number;
    success: boolean;
};

export class PetRenameResultMessage implements IIncomingPacket<PetRenameResultMessageType> {
    public parse(wrapper: IMessageDataWrapper): PetRenameResultMessageType {
        return {
            petId: wrapper.readInt(),
            success: wrapper.readBoolean(),
        };
    }
}
