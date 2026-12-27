// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper, ParseInts } from '@nitrodevco/nitro-api';

export type PetCommandsMessageType = {
    petId: number;
    /** Every command the breed can learn... */
    allCommands: number[];
    /** ...and the ones this pet has been taught. Both are `pet.command.<id>` keys. */
    enabledCommands: number[];
};

export class PetCommandsMessage implements IIncomingPacket<PetCommandsMessageType> {
    public parse(wrapper: IMessageDataWrapper): PetCommandsMessageType {
        return {
            petId: wrapper.readInt(),
            allCommands: ParseInts(wrapper),
            enabledCommands: ParseInts(wrapper),
        };
    }
}
