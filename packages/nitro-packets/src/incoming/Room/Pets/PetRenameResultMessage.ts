// Body filled by hand from build 116's parser - the generator has no preserve step, so re-apply after a regeneration.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/**
 * Build 116's `UnknownMessageEvent_c70846`, the answer to `RenamePetComposer`: the pet, and whether
 * it took the name. The rename dialog (`UnknownClass_1e4f20.onResult`) and the inventory
 * (`IncomingMessages`, which asks for the pet list again) both listen.
 */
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
